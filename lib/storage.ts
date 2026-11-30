"use client";

export function getLS<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function setLS(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable */
  }
}

const UTM_KEY = "ab_utm"; // first touch (kept forever)
const UTM_LATEST_KEY = "ab_utm_latest"; // most recent campaign touch
const AREA_KEY = "ab_area";
const UTM_FIELDS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid", "gclid"];

/** Area names we track interest for (West Hyderabad pilot + others). */
export const AREAS = ["Kukatpally", "KPHB", "Miyapur", "Gachibowli", "Kondapur"];

function fromUrl(): Record<string, string> {
  const p = new URLSearchParams(location.search);
  const out: Record<string, string> = {};
  for (const k of UTM_FIELDS) {
    const v = p.get(k);
    if (v) out[k] = v.slice(0, 120);
  }
  return out;
}

/**
 * First touch: saved once, never overwritten.
 * Latest touch: replaced whenever the visitor arrives from a new campaign link.
 * No personal data is stored here: only campaign tags, landing path and time.
 */
export function captureUtm() {
  const now = new Date().toISOString();
  const tags = fromUrl();
  const hasCampaign = Object.keys(tags).length > 0;
  if (!getLS<Record<string, string> | null>(UTM_KEY, null)) {
    const out: Record<string, string> = { ...tags };
    if (document.referrer && !document.referrer.includes(location.host)) out.referrer = new URL(document.referrer).hostname;
    if (!out.utm_source && /instagram/i.test(navigator.userAgent)) out.utm_source = "instagram";
    out.landing = location.pathname;
    out.first_visit = now;
    setLS(UTM_KEY, out);
  }
  if (hasCampaign) setLS(UTM_LATEST_KEY, { ...tags, landing: location.pathname, at: now });
  const area = new URLSearchParams(location.search).get("area");
  if (area) setInterestedArea(area);
  return hasCampaign ? tags : null;
}

export function getUtm(): Record<string, string> {
  return getLS<Record<string, string>>(UTM_KEY, {});
}

export function getLatestUtm(): Record<string, string> {
  return getLS<Record<string, string>>(UTM_LATEST_KEY, {});
}

export function setInterestedArea(area: string) {
  const a = AREAS.find((x) => x.toLowerCase() === String(area).toLowerCase());
  if (a) setLS(AREA_KEY, a);
}

export function getInterestedArea(): string {
  return getLS<string>(AREA_KEY, "");
}
