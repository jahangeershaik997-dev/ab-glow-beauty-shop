import { requireAdmin } from "@/lib/admin-guard";
import { jsonNoStore } from "@/lib/admin-api";
import { compareByLocation, parseCoords, resolveDelivery } from "@/lib/delivery";
import { loadStoreFresh } from "@/lib/store";

/** Admin tool: what would the storefront assign, and why? */
export async function POST(req: Request) {
  const g = await requireAdmin(req);
  if ("error" in g) return g.error;
  const b = (await req.json().catch(() => ({}))) as { pincode?: string; location?: string };
  const store = await loadStoreFresh();
  const coords = b.location ? parseCoords(b.location) : null;
  if (b.location && !coords) return jsonNoStore({ error: "Could not read coordinates. Paste \"17.385, 78.486\" or a Google Maps link containing @lat,lng." }, 400);
  const byPincode = b.pincode ? resolveDelivery(store, { pincode: b.pincode, mode: "pincode" }) : null;
  const byLocation = b.pincode && coords ? resolveDelivery(store, { pincode: b.pincode, mode: "location", coords }) : null;
  const locationOnly = coords ? compareByLocation(coords, store.branches) : null;
  return jsonNoStore({ ok: true, source: store.source, storeError: store.error || null, coords, byPincode, byLocation, locationOnly });
}
