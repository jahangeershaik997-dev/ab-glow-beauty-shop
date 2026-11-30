import { ImageResponse } from "next/og";

export const alt = "AB Glow and Beauty Cream — Where glow meets true beauty.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OG() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#0B0F1A", display: "flex", flexDirection: "column", justifyContent: "center", padding: 90, color: "#F4EFE6", fontFamily: "serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <div style={{ width: 96, height: 96, borderRadius: 48, border: "3px solid #D4AF61", color: "#D4AF61", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40 }}>AB</div>
          <div style={{ fontSize: 30, letterSpacing: 8, color: "#D4AF61" }}>AB GLOW AND BEAUTY CREAM™</div>
        </div>
        <div style={{ fontSize: 92, marginTop: 50, lineHeight: 1.05 }}>Where glow meets</div>
        <div style={{ fontSize: 92, color: "#D4AF61", fontStyle: "italic" }}>true beauty.</div>
        <div style={{ fontSize: 30, marginTop: 40, color: "#A9AFBF" }}>Trademarked brand · 7 stores · Same-day delivery in Hyderabad</div>
      </div>
    ),
    size,
  );
}
