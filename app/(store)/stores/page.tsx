import type { Metadata } from "next";
import { getStore } from "@/lib/store";
import { StoreCard } from "@/components/StoreCard";

export const metadata: Metadata = {
  title: "Stores",
  description: "Visit any of our 7 AB Glow stores in Barkas, Moinbagh, Tappachabutra, Santoshnagar, Attapur, Mumtazbagh and Nizamabad.",
  alternates: { canonical: "/stores" },
};

export default async function StoresPage() {
  const branches = (await getStore()).branches.filter((b) => b.active);
  const hyd = branches.filter((b) => b.city === "Hyderabad");
  const other = branches.filter((b) => b.city !== "Hyderabad");
  return (
    <div className="bg-cream text-ink">
      <section className="container-x py-10 md:py-16">
        <p className="eyebrow !text-[#9a7a35]">Our stores</p>
        <h1 className="h2 mt-3 text-ink">{branches.length} stores. Call, WhatsApp or visit.</h1>
        <h2 className="mt-10 font-serif text-2xl text-ink">Hyderabad</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {hyd.map((b) => <StoreCard key={b.id} b={b} />)}
        </div>
        <h2 className="mt-12 font-serif text-2xl text-ink">Nizamabad</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {other.map((b) => <StoreCard key={b.id} b={b} />)}
        </div>
      </section>
    </div>
  );
}
