import Link from "next/link";

export default function NotFound() {
  return (
    <section className="container-x py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="h2 mt-3">Page not found</h1>
      <Link href="/shop" className="btn-gold mt-8">Go to shop</Link>
    </section>
  );
}
