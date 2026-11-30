import { getStore } from "@/lib/store";
import { StoreProvider } from "@/components/StoreProvider";
import { CartProvider } from "@/components/CartProvider";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { StickyOrder } from "@/components/StickyOrder";
import { LeadPopup } from "@/components/LeadPopup";
import { InstallPrompt } from "@/components/InstallPrompt";
import { Analytics } from "@/components/Analytics";
import { ClientBoot } from "@/components/ClientBoot";
import { sheetConfig } from "@/lib/sheet";

export const revalidate = 60;

export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const { products, branches, coverage, settings } = await getStore();
  return (
    <StoreProvider value={{ products, branches, coverage, settings }}>
      <CartProvider>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-gold focus:px-3 focus:py-2 focus:text-ink">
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
      <Analytics />
    </StoreProvider>
  );
}
