import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { visible } from "@/data/products";
import { getStore } from "@/lib/store";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const visibleProducts = visible((await getStore()).products);
  const now = new Date();
  const pages = ["", "/shop", "/stores", "/privacy", "/terms", "/refund"].map((p) => ({
    url: site.url + p,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.7,
  }));
  return [...pages, ...visibleProducts.map((p) => ({ url: `${site.url}/product/${p.slug}`, lastModified: now, priority: 0.8 }))];
}
