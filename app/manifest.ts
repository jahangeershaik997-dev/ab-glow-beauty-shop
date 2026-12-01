import type { MetadataRoute } from "next";
import { site } from "@/config/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: site.trademark,
    lang: "en-IN",
    dir: "ltr",
    categories: ["shopping", "beauty", "lifestyle"],
    short_name: site.shortName,
    description: site.tagline,
    start_url: "/?source=pwa",
    scope: "/",
    display: "standalone",
    background_color: "#F8F6F0",
    theme_color: "#1A2FA8",
    orientation: "portrait",
    screenshots: [
      { src: "/screenshots/home.png", sizes: "1080x1920", type: "image/png", form_factor: "narrow", label: "AB Glow home" },
      { src: "/screenshots/shop.png", sizes: "1080x1920", type: "image/png", form_factor: "narrow", label: "Shop the creams" },
      { src: "/screenshots/product.png", sizes: "1080x1920", type: "image/png", form_factor: "narrow", label: "Product details" },
    ],
    shortcuts: [
      { name: "Shop creams", url: "/shop?source=pwa-shortcut", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
      { name: "Our stores", url: "/stores?source=pwa-shortcut", icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }] },
    ],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
