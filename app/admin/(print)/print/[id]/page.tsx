import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { getStaffSession } from "@/lib/admin-guard";
import { scopedLists } from "@/lib/scope-data";
import { site } from "@/config/site";
import { PrintButton } from "./PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Print", robots: { index: false } };

const rs = (n: number) => `₹${Math.round(n || 0).toLocaleString("en-IN")}`;
const ROYAL = "#1A2FA8", INK = "#162378", GOLD = "#C99D2F", MUTED = "#5C637A";

/** Printable bill (A4/A5) or delivery slip for one order. Staff only; no data leaves the CRM. */
export default async function PrintPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ type?: string }> }) {
  const session = await getStaffSession();
  if (!session) redirect("/admin/login");
  const id = decodeURIComponent((await params).id);
  const slip = (await searchParams).type === "slip";
  const r = (await scopedLists(session)).o;
  if (!r.ok) return <p style={{ padding: 24 }}>Could not load the order: {r.error}</p>;
  const o = r.orders.find((x) => x.orderId === id);
  if (!o) notFound();

  const map = o.address.match(/https:\/\/maps\.google\.com\/\?q=[-0-9.,]+/)?.[0] || "";
  const addr = o.address.replace(/\n?Location:\s*https:\/\/maps\.google\.com\/\?q=[-0-9.,]+/, "").trim();
  const qr = map ? await QRCode.toString(map, { type: "svg", margin: 0, color: { dark: INK, light: "#ffffff" } }) : "";
  const date = o.createdAt ? new Date(o.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : o.dateTime;
  const fees: [string, number][] = (
    [["Delivery", o.deliveryFee], ["Cold pack", o.coldPackFee], ["Pickup", o.pickupFee], ["COD fee", o.codFee]] as [string, number][]
  ).filter(([, v]) => v);

  return (
    <div style={{ background: "#F8F6F0", minHeight: "100vh", padding: 16, fontFamily: "Montserrat, Arial, sans-serif", color: INK }}>
      <style>{`@media print { .noprint { display:none !important } body, div { background:#fff !important } .sheet { box-shadow:none !important; border:0 !important; margin:0 !important; } @page { size: ${slip ? "A6" : "A5"}; margin: 8mm } }`}</style>
      <div className="noprint" style={{ maxWidth: 560, margin: "0 auto 12px", display: "flex", gap: 8, flexWrap: "wrap" }}>
        <a href={`/admin/orders/${encodeURIComponent(o.orderId)}`} style={{ color: ROYAL }}>← Back to order</a>
        <span style={{ flex: 1 }} />
        <a href={`?type=${slip ? "bill" : "slip"}`} style={{ color: ROYAL, fontWeight: 600 }}>{slip ? "Show bill" : "Show delivery slip"}</a>
        <PrintButton />
      </div>
      <div className="sheet" style={{ maxWidth: 560, margin: "0 auto", background: "#fff", border: "1px solid #e6e2d6", borderRadius: 16, overflow: "hidden" }}>
        <div style={{ background: `linear-gradient(135deg,#2747E0,${ROYAL},#14237E)`, color: "#fff", padding: "18px 22px", WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
            <div>
              <div style={{ fontFamily: "Georgia, 'Playfair Display', serif", fontSize: 22 }}>AB Glow<sup style={{ fontSize: 10, color: GOLD }}>™</sup></div>
              <div style={{ fontSize: 9, letterSpacing: 3, textTransform: "uppercase", color: "#d6defa" }}>and Beauty Cream</div>
            </div>
            <div style={{ textAlign: "right" }}>
              <div style={{ fontSize: 10, letterSpacing: 3, textTransform: "uppercase", color: GOLD, fontWeight: 700 }}>{slip ? "Delivery slip" : "Bill"}</div>
              <div style={{ fontFamily: "Georgia, serif", fontSize: 20 }}>{o.orderId}</div>
              <div style={{ fontSize: 11, color: "#d6defa" }}>{date}</div>
            </div>
          </div>
        </div>

        <div style={{ padding: "16px 22px" }}>
          <div style={{ fontSize: 10, letterSpacing: 2, textTransform: "uppercase", color: GOLD, fontWeight: 700 }}>{slip ? "Deliver to" : "Billed to"}</div>
          <div style={{ display: "flex", gap: 14, marginTop: 6 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: slip ? 18 : 15 }}>{o.customer || "Customer"}</div>
              <div style={{ fontSize: slip ? 18 : 14, fontWeight: slip ? 700 : 400 }}>+91 {o.phone}</div>
              <div style={{ marginTop: 4, fontSize: 13, color: MUTED, whiteSpace: "pre-line" }}>
                {[addr, o.landmark && `Landmark: ${o.landmark}`, o.pincode].filter(Boolean).join("\n") || "Address on WhatsApp"}
              </div>
              <div style={{ marginTop: 4, fontSize: 12, color: MUTED }}>Branch: <b style={{ color: INK }}>{o.branch || "To confirm"}</b> · {o.fulfilment === "pickup" ? "Pickup" : "Delivery"}</div>
            </div>
            {slip && qr && (
              <div style={{ width: 96, textAlign: "center", fontSize: 10, color: MUTED }}>
                <div dangerouslySetInnerHTML={{ __html: qr }} />
                Scan for map
              </div>
            )}
          </div>

          <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 14, fontSize: 14 }}>
            <thead>
              <tr style={{ background: ROYAL, color: "#fff", WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}>
                <th style={{ textAlign: "left", padding: "7px 8px" }}>Item</th>
                <th style={{ padding: "7px 8px" }}>Qty</th>
                {!slip && <th style={{ textAlign: "right", padding: "7px 8px" }}>Amount</th>}
              </tr>
            </thead>
            <tbody>
              {o.itemLines.map((l, i) => (
                <tr key={i} style={{ borderBottom: "1px solid #eeeae0" }}>
                  <td style={{ padding: "7px 8px" }}>{l.name}{l.size ? <span style={{ color: MUTED }}> · {l.size}</span> : null}</td>
                  <td style={{ padding: "7px 8px", textAlign: "center" }}>{l.qty}</td>
                  {!slip && <td style={{ padding: "7px 8px", textAlign: "right" }}>{rs(l.total || 0)}</td>}
                </tr>
              ))}
            </tbody>
          </table>

          {!slip && (
            <table style={{ width: "100%", marginTop: 8, fontSize: 13 }}>
              <tbody>
                <tr><td style={{ color: MUTED }}>Subtotal</td><td style={{ textAlign: "right" }}>{rs(o.subtotal)}</td></tr>
                {fees.map(([k, v]) => <tr key={k}><td style={{ color: MUTED }}>{k}</td><td style={{ textAlign: "right" }}>{rs(v)}</td></tr>)}
                {o.discount > 0 && <tr><td style={{ color: MUTED }}>Coupon {o.coupon}</td><td style={{ textAlign: "right" }}>−{rs(o.discount)}</td></tr>}
                <tr><td style={{ fontWeight: 700, fontSize: 16, paddingTop: 6 }}>Total</td><td style={{ textAlign: "right", fontWeight: 700, fontSize: 16, paddingTop: 6 }}>{rs(o.total)}</td></tr>
              </tbody>
            </table>
          )}

          <div style={{ marginTop: 12, padding: "10px 12px", borderRadius: 12, background: "#EEF1FB", fontSize: 13, WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}>
            {slip ? (
              <>
                <b>{o.paymentStatus === "Unpaid" || !o.paymentStatus ? `Collect ${rs(o.total)}` : "Already paid"}</b> · {o.paymentType}
                <div style={{ color: MUTED, marginTop: 2 }}>Keep the cream cold. Hand over with the ice pack.</div>
              </>
            ) : (
              <>Payment: <b>{o.paymentStatus || "Unpaid"}</b> · {o.paymentType}</>
            )}
          </div>
        </div>
        <div style={{ padding: "10px 22px", background: "#F8F6F0", fontSize: 11, color: MUTED, WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" }}>
          AB Glow and Beauty Cream™ · Where glow meets true beauty. · WhatsApp +{site.whatsappNumber} · Please keep the cream refrigerated.
        </div>
      </div>
    </div>
  );
}
