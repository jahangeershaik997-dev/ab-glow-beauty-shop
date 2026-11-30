import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { visible } from "@/data/products";
import { getStore } from "@/lib/store";
import { isPickupPublic } from "@/data/pickup-points";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const store = await getStore();
  const visibleProducts = visible(store.products);
  // Only operational, owner-approved pickup pages are listed.
  const pickups = store.pickupPoints.filter(isPickupPublic).map((p) => ({ url: `${site.url}/pickup/${p.slug}`, lastModified: new Date(), priority: 0.6 }));
  const now = new Date();
  const pages = ["", "/shop", "/stores", "/privacy", "/terms", "/refund"].map((p) => ({
    url: site.url + p,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.7,
  }));
  return [...pages, ...pickups, ...visibleProducts.map((p) => ({ url: `${site.url}/product/${p.slug}`, lastModified: now, priority: 0.8 }))];
}
