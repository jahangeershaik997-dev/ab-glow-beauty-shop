import { mapsLink, type Branch } from "@/data/branches";
import { site } from "@/config/site";
import { ChatIcon, PhoneIcon, PinIcon } from "./Icons";

export function StoreCard({ b }: { b: Branch }) {
  const wa = `https://wa.me/91${b.phones[0]}?text=${encodeURIComponent(`Hi AB Glow ${b.name}, I would like to order.`)}`;
  return (
    <article className="flex flex-col rounded-xl border border-deep/10 bg-white p-5">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-serif text-2xl text-deep">{b.name}</h3>
        {b.isHeadOffice && <span className="rounded-full bg-ink px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold">Head office</span>}
        {b.city === "Nizamabad" && <span className="rounded-full border border-deep/20 px-2.5 py-1 text-[10px] uppercase tracking-wider text-deep/70">Nizamabad</span>}
      </div>
      <p className="mt-2 text-sm text-deep/70">{b.address}</p>
      <p className="mt-2 text-sm text-deep/80">
        {b.phones.map((p, i) => (
          <a key={p} href={`tel:+91${p}`} className="hover:underline">
            {i > 0 && " · "}+91 {p}
          </a>
        ))}
      </p>
      <div className="mt-auto flex flex-wrap gap-2 pt-5">
        <a href={`tel:+91${b.phones[0]}`} className="btn-outline-dark"><PhoneIcon /> Call</a>
        <a href={wa} target="_blank" rel="noopener" className="btn-outline-dark"><ChatIcon /> WhatsApp</a>
        <a href={mapsLink(b)} target="_blank" rel="noopener" className="btn-outline-dark" aria-label={`Directions to ${b.name} on Google Maps`}><PinIcon /> Maps</a>
      </div>
      <span className="sr-only">{site.shortName} store</span>
    </article>
  );
}
