"use client";

import QRCode from "qrcode";
import { useEffect, useMemo, useState } from "react";
import { Card, inputCls, labelCls } from "./ui";

const PAGES = [
  { path: "/pickup/west-hyderabad", label: "West Hyderabad pickup page (banner)" },
  { path: "/", label: "Home" },
  { path: "/shop", label: "Shop" },
  { path: "/areas/kukatpally", label: "Kukatpally page (draft)" },
];
const clean = (v: string) => v.trim().toLowerCase().replace(/[^a-z0-9_-]+/g, "_").slice(0, 60);

/** Builds a tagged link + QR code. Analytics counts visits per campaign; it does not identify people. */
export function CampaignLinkBuilder({ base, fallbackDomain }: { base: string; fallbackDomain: string }) {
  const [f, setF] = useState({ path: PAGES[0].path, source: "villa_banner", medium: "offline", campaign: "west_hyderabad_pickup", content: "", area: "" });
  const [svg, setSvg] = useState("");
  const url = useMemo(() => {
    const p = new URLSearchParams();
    if (f.source) p.set("utm_source", clean(f.source));
    if (f.medium) p.set("utm_medium", clean(f.medium));
    if (f.campaign) p.set("utm_campaign", clean(f.campaign));
    if (f.content) p.set("utm_content", clean(f.content));
    if (f.area) p.set("area", f.area);
    return `${base}${f.path}?${p.toString()}`;
  }, [f, base]);
  useEffect(() => {
    QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M", color: { dark: "#0B0F1A", light: "#FFFFFF" } }).then(setSvg).catch(() => setSvg(""));
  }, [url]);
  return (
    <div className="grid gap-4 md:grid-cols-[1fr_320px]">
      <Card>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="sm:col-span-2">
            <span className={labelCls}>Page</span>
            <select className={inputCls} value={f.path} onChange={(e) => setF({ ...f, path: e.target.value })}>
              {PAGES.map((p) => <option key={p.path} value={p.path}>{p.label}</option>)}
            </select>
          </label>
          <label><span className={labelCls}>Source (where)</span><input className={inputCls} value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })} placeholder="villa_banner, instagram_bio" /></label>
          <label><span className={labelCls}>Medium (type)</span><input className={inputCls} value={f.medium} onChange={(e) => setF({ ...f, medium: e.target.value })} placeholder="offline, social, whatsapp" /></label>
          <label><span className={labelCls}>Campaign</span><input className={inputCls} value={f.campaign} onChange={(e) => setF({ ...f, campaign: e.target.value })} /></label>
          <label><span className={labelCls}>Variant (optional)</span><input className={inputCls} value={f.content} onChange={(e) => setF({ ...f, content: e.target.value })} placeholder="e.g. gate_banner_v1" /></label>
          <label>
            <span className={labelCls}>Area (optional)</span>
            <select className={inputCls} value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })}>
              <option value="">None</option>
              {["Kukatpally", "KPHB", "Miyapur", "Gachibowli", "Kondapur"].map((a) => <option key={a}>{a}</option>)}
            </select>
          </label>
        </div>
        <p className={`${labelCls} mt-4`}>Link</p>
        <p className="mt-1 break-all rounded-lg border border-white/10 bg-ink p-3 font-mono text-xs text-cream">{url}</p>
        <button type="button" className="btn-gold-sm mt-3" onClick={() => navigator.clipboard?.writeText(url)}>Copy link</button>
        <p className="mt-3 text-xs text-muted">
          Uses the current site address. If you later move to {fallbackDomain.replace("https://", "")}, the old link keeps working, so printed QR codes stay valid.
          Analytics shows how many visits and orders each link brings; it does not tell you who each visitor is.
        </p>
      </Card>
      <Card className="text-center">
        <p className={labelCls}>QR code</p>
        {svg ? <div className="mx-auto mt-2 w-56 rounded bg-white p-2" dangerouslySetInnerHTML={{ __html: svg }} /> : <p className="mt-6 text-sm text-muted">Generating…</p>}
        {svg && (
          <a className="btn-outline mt-3 min-h-[40px] px-4 text-sm" download={`abglow-qr-${clean(f.source)}.svg`} href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}>
            Download SVG (for print)
          </a>
        )}
        <p className="mt-2 text-xs text-muted">Test-scan it with your phone before printing.</p>
      </Card>
    </div>
  );
}
