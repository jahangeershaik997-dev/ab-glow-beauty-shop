import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { visibleProducts } from "@/data/products";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const pages = ["", "/shop", "/stores", "/privacy", "/terms", "/refund"].map((p) => ({
    url: site.url + p,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.7,
  }));
  return [...pages, ...visibleProducts.map((p) => ({ url: `${site.url}/product/${p.slug}`, lastModified: now, priority: 0.8 }))];
}
