/** Business-process-flow bar (stage chevrons), like a Power Apps record header. */
export function ProcessFlow({ steps, current }: { steps: readonly string[]; current: string }) {
  const flow = steps.filter((s) => s !== "Cancelled");
  const cancelled = current === "Cancelled";
  const at = flow.indexOf(current);
  return (
    <div className="overflow-x-auto rounded-xl border border-gold/25 bg-ink2 p-2" aria-label="Order progress">
      <ol className="flex min-w-max">
        {flow.map((s, i) => {
          const done = !cancelled && i < at;
          const now = !cancelled && i === at;
          return (
            <li
              key={s}
              aria-current={now ? "step" : undefined}
              className={`relative -ml-2 flex items-center gap-2 py-2 pl-6 pr-5 text-xs font-medium first:ml-0 first:pl-4 [clip-path:polygon(0_0,calc(100%-12px)_0,100%_50%,calc(100%-12px)_100%,0_100%,12px_50%)] first:[clip-path:polygon(0_0,calc(100%-12px)_0,100%_50%,calc(100%-12px)_100%,0_100%)] ${
                now ? "bg-gold text-deep" : done ? "bg-gold/25 text-cream" : "bg-line/5 text-muted"
              }`}
            >
              <span className={`grid h-5 w-5 place-items-center rounded-full text-[10px] ${now ? "bg-ink text-gold" : done ? "bg-gold text-deep" : "border border-line/20"}`}>
                {done ? "✓" : i + 1}
              </span>
              {s}
            </li>
          );
        })}
        {cancelled && <li className="ml-2 self-center rounded-full bg-red-500/20 px-3 py-1 text-xs text-red-700">Cancelled</li>}
      </ol>
    </div>
  );
}
