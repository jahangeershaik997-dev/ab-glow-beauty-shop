/** Shown instantly while a CRM page loads its data. */
export default function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading" className="animate-pulse">
      <div className="h-9 w-48 rounded bg-white/10" />
      <div className="mt-3 h-4 w-72 rounded bg-white/5" />
      <div className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-28 rounded-xl border border-white/10 bg-ink2" />
        ))}
      </div>
      <div className="mt-6 space-y-2">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-16 rounded-xl border border-white/10 bg-ink2" />
        ))}
      </div>
    </div>
  );
}
