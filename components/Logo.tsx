import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5" aria-label="AB Glow home">
      <span className="grid h-9 w-9 place-items-center rounded-full border border-gold/70 font-serif text-[15px] font-semibold tracking-wide text-gold">
        AB
      </span>
      <span className="leading-tight">
        <span className="block font-serif text-lg text-cream">
          AB Glow<sup className="ml-0.5 text-[9px] text-gold">™</sup>
        </span>
        <span className="block text-[10px] uppercase tracking-[0.22em] text-muted">and Beauty Cream</span>
      </span>
    </Link>
  );
}
