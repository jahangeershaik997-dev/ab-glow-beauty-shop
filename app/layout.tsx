import type { Metadata, Viewport } from "next";
import { Playfair_Display, Montserrat } from "next/font/google";
import "./globals.css";
import { site } from "@/config/site";

const serif = Playfair_Display({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-serif", display: "swap" });
const sans = Montserrat({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.trademark} | ${site.tagline}`, template: `%s | ${site.shortName}` },
  description: site.description,
  applicationName: site.shortName,
  keywords: ["AB Glow", "beauty cream Hyderabad", "skincare Hyderabad", "glow cream", "same-day delivery Hyderabad"],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: site.url,
    siteName: site.trademark,
    title: `${site.trademark}`,
    description: site.description,
  },
  twitter: { card: "summary_large_image", title: site.trademark, description: site.description },
  appleWebApp: { capable: true, title: site.shortName, statusBarStyle: "black-translucent" },
  icons: { icon: "/icons/icon-192.png", apple: "/icons/apple-touch-icon.png" },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#1A2FA8",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: site.trademark,
  url: site.url,
  slogan: site.tagline,
  telephone: "+91" + site.supportPhone,
  address: { "@type": "PostalAddress", addressLocality: "Hyderabad", addressRegion: "Telangana", addressCountry: "IN" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className={`${serif.variable} ${sans.variable}`} style={{ backgroundColor: "#F8F6F0" }}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        {children}
      </body>
    </html>
  );
}
