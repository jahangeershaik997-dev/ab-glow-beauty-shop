export function Legal({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <section className="container-x max-w-3xl py-12 md:py-20">
      <p className="eyebrow">Legal</p>
      <h1 className="h2 mt-3">{title}</h1>
      <p className="mt-3 text-sm text-muted">Last updated: {updated}</p>
      <div className="prose-legal mt-6">{children}</div>
    </section>
  );
}
