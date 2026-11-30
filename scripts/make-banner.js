/**
 * Generates the villa pickup banner PREVIEW (docs/banner/). Not for printing until approved.
 * Usage: BANNER_BASE_URL=https://ab-glow-beauty-shop.vercel.app node scripts/make-banner.js
 * The QR opens the first-party pickup page (which offers the WhatsApp button); no house number.
 */
const fs = require("fs");
const path = require("path");
const QRCode = require("qrcode");

const base = (process.env.BANNER_BASE_URL || process.env.NEXT_PUBLIC_PRODUCTION_URL || "https://ab-glow-beauty-shop.vercel.app").replace(/\/$/, "");
const qrUrl = `${base}/pickup/kukatpally?utm_source=villa_banner&utm_medium=offline&utm_campaign=west_hyderabad_pickup&utm_content=main_banner`;
const out = path.join(__dirname, "..", "docs", "banner");

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const svg = await QRCode.toString(qrUrl, { type: "svg", errorCorrectionLevel: "H", margin: 2, color: { dark: "#0b1a33", light: "#ffffff" } });
  fs.writeFileSync(path.join(out, "villa-banner-qr.svg"), svg);
  await QRCode.toFile(path.join(out, "villa-banner-qr.png"), qrUrl, { errorCorrectionLevel: "H", margin: 2, width: 1200 });
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>AB Glow — Kukatpally pickup banner (PREVIEW)</title>
<style>
@page{size:6ft 3ft;margin:0}
*{box-sizing:border-box;margin:0}
body{width:1800px;height:900px;background:#0b1a33;color:#f6efe2;font-family:Georgia,'Times New Roman',serif;display:flex}
.l{flex:1;padding:60px 70px;display:flex;flex-direction:column;justify-content:space-between;border:10px solid #c9a24b}
.brand{font-size:50px;letter-spacing:3px;color:#c9a24b}.tag{font-size:26px;font-style:italic;opacity:.9}
h1{font-size:84px;line-height:1.05;letter-spacing:1px}
.pp{font-size:42px;color:#c9a24b;letter-spacing:4px}.area{font-size:30px;margin-top:6px}
.row{display:flex;gap:40px;font-size:30px}.row b{color:#c9a24b}
.note{font-size:28px}.note small{display:block;font-size:22px;opacity:.85;margin-top:6px}
.r{width:560px;background:#f6efe2;color:#0b1a33;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px;text-align:center}
.r img{width:430px;height:430px}.call{font-size:30px;margin-bottom:18px;letter-spacing:2px}.num{font-size:58px;font-weight:bold}
.scan{font-size:24px;margin-top:16px;font-family:Arial,sans-serif}
</style></head><body>
<div class="l">
 <div><div class="brand">AB GLOW AND BEAUTY CREAM™</div><div class="tag">Where glow meets true beauty.</div></div>
 <h1>YOUR GLOW,<br>NOW CLOSER TO HOME.</h1>
 <div><div class="pp">KUKATPALLY PICKUP POINT</div><div class="area">Ramarao Nagar · Kukatpally · Hyderabad – 500072</div></div>
 <div class="row"><span><b>Order online. Collect here.</b></span><span>Creams stored refrigerated.</span></div>
 <div class="note">24/7 pickup by prior confirmation only<small>Call or WhatsApp and receive confirmation before visiting.</small></div>
</div>
<div class="r">
 <div class="call">CALL / WHATSAPP</div><div class="num">90003 14625</div>
 <img src="villa-banner-qr.png" alt="QR code">
 <div class="scan">SCAN TO ORDER ON WHATSAPP</div>
</div></body></html>`;
  fs.writeFileSync(path.join(out, "villa-banner-PREVIEW.html"), html);
  fs.writeFileSync(path.join(out, "qr-url.txt"), qrUrl + "\n");
  console.log(qrUrl);
})();
