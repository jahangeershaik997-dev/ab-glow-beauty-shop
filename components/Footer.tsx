import Link from "next/link";
import { site } from "@/config/site";
import { Logo } from "./Logo";
import { AnalyticsSettingsLink } from "./ConsentBanner";

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-ink pb-28 pt-14 md:pb-14">
      <div className="container-x grid gap-10 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-4 max-w-sm text-sm text-muted">{site.tagline} A trademarked Hyderabad skincare brand with 7 stores and same-day delivery.</p>
        </div>
        <div>
          <h3 className="eyebrow">Shop</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/80">
            <li><Link href="/shop" className="hover:text-gold">All products</Link></li>
            <li><Link href="/stores" className="hover:text-gold">Our stores</Link></li>
            <li><Link href="/cart" className="hover:text-gold">Cart</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="eyebrow">Help</h3>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/80">
            <li><a href={`https://wa.me/${site.whatsappNumber}`} className="hover:text-gold" target="_blank" rel="noopener">WhatsApp us</a></li>
            <li><a href={site.instagram} className="hover:text-gold" target="_blank" rel="noopener">Instagram @ab_glow_and_beauty</a></li>
            <li><a href={`tel:+91${site.supportPhone}`} className="hover:text-gold">Call +91 {site.supportPhone}</a></li>
            <li><Link href="/privacy" className="hover:text-gold">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-gold">Terms</Link></li>
            <li><Link href="/refund" className="hover:text-gold">Refund Policy</Link></li>
            <li><AnalyticsSettingsLink /></li>
          </ul>
        </div>
      </div>
      <div className="container-x mt-12 border-t border-white/10 pt-6 text-xs text-muted">
        © {new Date().getFullYear()} {site.trademark}. All rights reserved. For external use only. Patch test before first use.
      </div>
    </footer>
  );
}
