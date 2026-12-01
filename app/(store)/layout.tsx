import { getStore } from "@/lib/store";
import { isPickupPublic, publicPickupView } from "@/data/pickup-points";
import { StoreProvider } from "@/components/StoreProvider";
import { CartProvider } from "@/components/CartProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StickyOrder } from "@/components/StickyOrder";
import { LeadPopup } from "@/components/LeadPopup";
import { InstallPrompt } from "@/components/InstallPrompt";
import { Analytics } from "@/components/Analytics";
import { VisitCounter } from "@/components/VisitCounter";
import { ClientBoot } from "@/components/ClientBoot";
import { ConsentBanner } from "@/components/ConsentBanner";
import { sheetConfig } from "@/lib/sheet";

export const revalidate = 60;

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const { products, branches, coverage, settings, pickupPoints } = await getStore();
  return (
    <div className="theme-light min-h-screen bg-ink text-cream">
    <StoreProvider value={{ products, branches, coverage, settings, pickupPoints: pickupPoints.filter(isPickupPublic).map(publicPickupView) }}>
      <CartProvider>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-gold focus:px-3 focus:py-2 focus:text-deep">
          Skip to content
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
        <StickyOrder />
        {/* Shown only when sign-ups can actually be stored. */}
        <LeadPopup enabled={!!sheetConfig().url} />
        <InstallPrompt />
      </CartProvider>
      <ClientBoot />
      <ConsentBanner />
      <Analytics />
      <VisitCounter />
    </StoreProvider>
    </div>
  );
}
