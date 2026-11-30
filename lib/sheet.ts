import "server-only";

const url = () => process.env.GOOGLE_SHEET_WEBHOOK_URL || "";
const secret = () => process.env.GOOGLE_SHEET_WEBHOOK_SECRET || "";

export async function postToSheet(payload: Record<string, unknown>) {
  if (!url()) return { ok: false, skipped: true };
  try {
    const res = await fetch(url(), {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...payload, secret: secret() }),
      redirect: "follow",
      cache: "no-store",
    });
    return { ok: res.ok };
  } catch {
    return { ok: false };
  }
}

/** Ask the sheet whether this phone already used the first-order coupon. */
export async function couponUsed(phone: string): Promise<boolean> {
  if (!url()) return false;
  try {
    const u = new URL(url());
    u.searchParams.set("action", "couponUsed");
    u.searchParams.set("phone", phone);
    if (secret()) u.searchParams.set("secret", secret());
    const res = await fetch(u, { redirect: "follow", cache: "no-store" });
    const j = (await res.json()) as { used?: boolean };
    return !!j.used;
  } catch {
    return false;
  }
}
