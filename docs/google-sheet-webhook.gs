/**
 * AB Glow — Google Sheet webhook (Google Apps Script)
 *
 * SETUP
 * 1. Create a Google Sheet. Add two tabs named exactly: Orders  and  Leads
 * 2. Extensions → Apps Script. Delete the sample code and paste this whole file.
 * 3. (Optional, recommended) set SECRET below to a random string, and set the same
 *    value as GOOGLE_SHEET_WEBHOOK_SECRET in Vercel.
 * 4. Deploy → New deployment → type "Web app".
 *      Execute as: Me
 *      Who has access: Anyone
 *    Click Deploy, authorise, and copy the Web app URL (ends in /exec).
 * 5. In Vercel → Project → Settings → Environment Variables add
 *      GOOGLE_SHEET_WEBHOOK_URL = <that /exec URL>
 *    then redeploy.
 * 6. After editing this script later, use Deploy → Manage deployments → Edit →
 *    Version: New version, so the same URL keeps working.
 *
 * Headers are created automatically on the first row.
 */

const SECRET = ""; // must match GOOGLE_SHEET_WEBHOOK_SECRET (leave both empty to disable)

const ORDER_COLS = [
  "orderId", "dateTime", "customer", "phone", "area", "address", "landmark", "pincode",
  "items", "subtotal", "deliveryFee", "coldPackFee", "codFee", "discount", "total",
  "paymentType", "paymentId", "branch", "coupon", "source", "utm", "whatsappConsent",
  "status", "myShare", "ownerShare",
];
const LEAD_COLS = ["dateTime", "phone", "whatsappConsent", "source", "utm", "page", "status"];

function sheet_(name, cols) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.appendRow(cols);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, cols.length).setFontWeight("bold");
  }
  return sh;
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse(e.postData.contents || "{}");
    if (SECRET && data.secret !== SECRET) return json_({ ok: false, error: "unauthorised" });
    if (data.type === "lead") {
      const sh = sheet_("Leads", LEAD_COLS);
      sh.appendRow(LEAD_COLS.map((c) => data[c] ?? ""));
    } else {
      const sh = sheet_("Orders", ORDER_COLS);
      // Phone stored as text so leading digits are kept
      sh.appendRow(ORDER_COLS.map((c) => (c === "phone" ? "'" + (data[c] || "") : data[c] ?? "")));
    }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/** GET ?action=couponUsed&phone=XXXXXXXXXX → { used: true|false } */
function doGet(e) {
  const p = e.parameter || {};
  if (SECRET && p.secret !== SECRET) return json_({ ok: false, error: "unauthorised" });
  if (p.action === "couponUsed" && p.phone) {
    const sh = sheet_("Orders", ORDER_COLS);
    const last = sh.getLastRow();
    if (last < 2) return json_({ used: false });
    const phoneCol = ORDER_COLS.indexOf("phone") + 1;
    const couponCol = ORDER_COLS.indexOf("coupon") + 1;
    const statusCol = ORDER_COLS.indexOf("status") + 1;
    const phones = sh.getRange(2, phoneCol, last - 1, 1).getValues();
    const coupons = sh.getRange(2, couponCol, last - 1, 1).getValues();
    const statuses = sh.getRange(2, statusCol, last - 1, 1).getValues();
    const used = phones.some((r, i) =>
      String(r[0]).replace(/\D/g, "").slice(-10) === String(p.phone).slice(-10) &&
      String(coupons[i][0]).length > 0 &&
      String(statuses[i][0]).toLowerCase() !== "cancelled");
    return json_({ used });
  }
  return json_({ ok: true });
}
