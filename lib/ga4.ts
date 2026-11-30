import "server-only";
import crypto from "node:crypto";
import { unstable_cache } from "next/cache";

/**
 * GA4 Data API (read-only) for the owner's Marketing dashboard.
 * A measurement ID (G-…) only SENDS data; reading reports needs a Google Cloud service
 * account that has "Viewer" access on the GA4 property. Credentials are server-only:
 *   GA4_PROPERTY_ID      numeric property id (Admin → Property settings), e.g. 412345678
 *   GA4_CLIENT_EMAIL     service account email
 *   GA4_PRIVATE_KEY      service account private key (PEM; "\n" escapes are accepted)
 * Nothing here is ever sent to the browser.
 */

const TOKEN_URL = process.env.GA4_TOKEN_URL || "https://oauth2.googleapis.com/token";
const API_BASE = process.env.GA4_API_BASE || "https://analyticsdata.googleapis.com/v1beta";

export function ga4Config() {
  const propertyId = (process.env.GA4_PROPERTY_ID || "").replace(/\D/g, "");
  const email = process.env.GA4_CLIENT_EMAIL || "";
  const key = (process.env.GA4_PRIVATE_KEY || "").replace(/\\n/g, "\n");
  const missing = [!propertyId && "GA4_PROPERTY_ID", !email && "GA4_CLIENT_EMAIL", !key && "GA4_PRIVATE_KEY"].filter(Boolean) as string[];
  return { propertyId, email, key, ready: missing.length === 0, missing };
}

const b64u = (b: Buffer | string) => Buffer.from(b).toString("base64").replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");

async function accessToken(email: string, key: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const head = b64u(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64u(JSON.stringify({ iss: email, scope: "https://www.googleapis.com/auth/analytics.readonly", aud: TOKEN_URL, iat: now, exp: now + 3600 }));
  const sig = b64u(crypto.sign("RSA-SHA256", Buffer.from(`${head}.${claims}`), key));
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${head}.${claims}.${sig}` }),
    cache: "no-store",
  });
  const j = (await res.json().catch(() => ({}))) as { access_token?: string; error_description?: string; error?: string };
  if (!res.ok || !j.access_token) throw new Error(`Google sign-in failed: ${j.error_description || j.error || res.status}`);
  return j.access_token;
}

type Row = { dims: string[]; mets: number[] };
type ReportReq = { dimensions?: string[]; metrics: string[]; limit?: number; dimensionFilter?: unknown; orderBys?: unknown[] };

async function runReport(token: string, propertyId: string, start: string, end: string, r: ReportReq): Promise<Row[]> {
  const res = await fetch(`${API_BASE}/properties/${propertyId}:runReport`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      dateRanges: [{ startDate: start, endDate: end }],
      dimensions: (r.dimensions || []).map((name) => ({ name })),
      metrics: r.metrics.map((name) => ({ name })),
      limit: r.limit || 25,
      dimensionFilter: r.dimensionFilter,
      orderBys: r.orderBys,
    }),
    cache: "no-store",
  });
  const j = (await res.json().catch(() => ({}))) as { rows?: { dimensionValues?: { value: string }[]; metricValues?: { value: string }[] }[]; error?: { message?: string } };
  if (!res.ok) throw new Error(j.error?.message || `GA4 report failed (HTTP ${res.status})`);
  return (j.rows || []).map((x) => ({ dims: (x.dimensionValues || []).map((d) => d.value), mets: (x.metricValues || []).map((m) => Number(m.value) || 0) }));
}

const unknown = (v: string) => (!v || v === "(not set)" ? "Unknown" : v);

/** Map GA source/medium to the buckets the owner asked for. */
export function sourceBucket(source: string, medium: string) {
  const s = (source || "").toLowerCase();
  const m = (medium || "").toLowerCase();
  if (s === "villa_banner") return "Banner QR";
  if (/instagram|ig\b|l\.instagram/.test(s)) return "Instagram";
  if (/whatsapp|wa\.me/.test(s)) return "WhatsApp";
  if (s === "google" && (m === "organic" || m === "cpc")) return m === "cpc" ? "Google Ads" : "Google search";
  if (/facebook|fb|meta/.test(s)) return "Facebook";
  if (s === "(direct)" || s === "direct") return "Direct";
  if (m === "offline") return "Other offline QR";
  if (m === "referral") return "Other websites";
  return s ? `Other (${source})` : "Unknown";
}

export type Ga4Report = {
  ok: true;
  fetchedAt: string;
  totals: { activeUsers: number; newUsers: number; sessions: number; pageViews: number };
  sources: { name: string; sessions: number }[];
  campaigns: { campaign: string; source: string; content: string; sessions: number }[];
  devices: { name: string; users: number }[];
  cities: { name: string; users: number }[];
  regions: { name: string; users: number }[];
  countries: { name: string; users: number }[];
  pages: { path: string; views: number }[];
  products: { name: string; views: number }[];
  events: Record<string, number>;
  qr: { sessions: number; whatsappClicks: number };
};

const FUNNEL_EVENTS = ["view_item", "add_to_cart", "begin_checkout", "order_placed", "purchase", "whatsapp_click", "generate_lead", "select_pickup", "campaign_landing"];

async function buildReport(start: string, end: string): Promise<Ga4Report> {
  const c = ga4Config();
  const token = await accessToken(c.email, c.key);
  const R = (r: ReportReq) => runReport(token, c.propertyId, start, end, r);
  const [tot, src, camp, dev, city, region, country, pages, prods, events, qrSessions, qrClicks] = await Promise.all([
    R({ metrics: ["activeUsers", "newUsers", "sessions", "screenPageViews"] }),
    R({ dimensions: ["sessionSource", "sessionMedium"], metrics: ["sessions"], limit: 50 }),
    R({ dimensions: ["sessionCampaignName", "sessionSource", "sessionManualAdContent"], metrics: ["sessions"], limit: 25 }),
    R({ dimensions: ["deviceCategory"], metrics: ["activeUsers"] }),
    R({ dimensions: ["city"], metrics: ["activeUsers"], limit: 15 }),
    R({ dimensions: ["region"], metrics: ["activeUsers"], limit: 10 }),
    R({ dimensions: ["country"], metrics: ["activeUsers"], limit: 10 }),
    R({ dimensions: ["pagePath"], metrics: ["screenPageViews"], limit: 10, orderBys: [{ metric: { metricName: "screenPageViews" }, desc: true }] }),
    R({ dimensions: ["itemName"], metrics: ["itemsViewed"], limit: 10 }).catch(() => [] as Row[]),
    R({ dimensions: ["eventName"], metrics: ["eventCount"], limit: 50, dimensionFilter: { filter: { fieldName: "eventName", inListFilter: { values: FUNNEL_EVENTS } } } }),
    R({ metrics: ["sessions"], dimensionFilter: { filter: { fieldName: "sessionSource", stringFilter: { value: "villa_banner" } } } }),
    R({
      metrics: ["eventCount"],
      dimensionFilter: { andGroup: { expressions: [{ filter: { fieldName: "sessionSource", stringFilter: { value: "villa_banner" } } }, { filter: { fieldName: "eventName", stringFilter: { value: "whatsapp_click" } } }] } },
      dimensions: ["eventName"],
    }),
  ]);
  const t = tot[0]?.mets || [0, 0, 0, 0];
  const buckets = new Map<string, number>();
  for (const r of src) buckets.set(sourceBucket(r.dims[0], r.dims[1]), (buckets.get(sourceBucket(r.dims[0], r.dims[1])) || 0) + r.mets[0]);
  return {
    ok: true,
    fetchedAt: new Date().toISOString(),
    totals: { activeUsers: t[0], newUsers: t[1], sessions: t[2], pageViews: t[3] },
    sources: [...buckets.entries()].map(([name, sessions]) => ({ name, sessions })).sort((a, b) => b.sessions - a.sessions),
    campaigns: camp.filter((r) => r.dims[0] && r.dims[0] !== "(not set)" && r.dims[0] !== "(direct)" && r.dims[0] !== "(organic)").map((r) => ({ campaign: r.dims[0], source: r.dims[1], content: unknown(r.dims[2]), sessions: r.mets[0] })),
    devices: dev.map((r) => ({ name: unknown(r.dims[0]), users: r.mets[0] })),
    cities: city.map((r) => ({ name: unknown(r.dims[0]), users: r.mets[0] })),
    regions: region.map((r) => ({ name: unknown(r.dims[0]), users: r.mets[0] })),
    countries: country.map((r) => ({ name: unknown(r.dims[0]), users: r.mets[0] })),
    pages: pages.map((r) => ({ path: r.dims[0], views: r.mets[0] })),
    products: prods.map((r) => ({ name: unknown(r.dims[0]), views: r.mets[0] })),
    events: Object.fromEntries(events.map((r) => [r.dims[0], r.mets[0]])),
    qr: { sessions: qrSessions[0]?.mets[0] || 0, whatsappClicks: qrClicks[0]?.mets[0] || 0 },
  };
}

const cached = unstable_cache(buildReport, ["ga4-report-v1"], { revalidate: 900 });

/** Cached for 15 minutes. Never throws: returns an honest error instead. */
export async function getGa4Report(start: string, end: string): Promise<Ga4Report | { ok: false; setup?: string[]; error: string }> {
  const c = ga4Config();
  if (!c.ready) return { ok: false, setup: c.missing, error: "Analytics setup pending" };
  try {
    return await cached(start, end);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "GA4 report failed" };
  }
}
