import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductCheckout } from "@/components/ProductCheckout";
import { ProductImage } from "@/components/ProductImage";
import { ProductStatusBadge } from "@/components/ProductStatusBadge";
import { getProductBySlug, getProducts } from "@/data/products-server";
import { getPaymentConfig } from "@/lib/payments";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  const list = await getProducts();
  return list.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Producto" };
  return { title: product.name, description: product.description };
}

export default async function ProductoPage({ params }: Props) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const payment = getPaymentConfig();

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <Link
        href="/tienda"
        className="text-sm uppercase tracking-wider text-valky-muted hover:text-valky-red transition-colors"
      >
        ← Volver a tienda
      </Link>

      <div className="mt-8 grid gap-12 lg:grid-cols-2">
        <div className="space-y-6">
          <div className="relative aspect-[16/10] w-full">
            <ProductImage
              src={product.image}
              alt={product.name}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 600px"
            />
            {product.badge && (
              <span className="absolute left-4 top-4 z-10 bg-valky-red px-2 py-0.5 text-xs font-bold uppercase text-valky-white">
                {product.badge}
              </span>
            )}
          </div>

          <div className="valky-card p-8">
            <div className="flex flex-wrap items-center gap-3 lg:hidden">
              <h1 className="text-3xl font-bold uppercase tracking-wide text-valky-white">
                {product.name}
              </h1>
              <ProductStatusBadge status={product.status} />
            </div>
            <p className="mt-4 leading-relaxed text-valky-muted lg:mt-0">
              {product.longDescription}
            </p>
            <ul className="mt-8 space-y-3">
              {product.features.map((f) => (
                <li key={f} className="flex gap-3 text-valky-silver">
                  <span className="font-mono text-valky-red">[+]</span>
                  {f}
                </li>
              ))}
            </ul>

            {product.systemRequirements && (
              <div className="mt-8 border-t border-[var(--valky-border)] pt-6">
                <h2 className="text-sm font-bold uppercase tracking-widest text-valky-white">
                  Requisitos
                </h2>
                <p className="mt-3 whitespace-pre-line text-sm text-valky-muted">
                  {product.systemRequirements}
                </p>
              </div>
            )}

            {product.changelog && (
              <div className="mt-6 border-t border-[var(--valky-border)] pt-6">
                <h2 className="text-sm font-bold uppercase tracking-widest text-valky-white">
                  Última actualización
                </h2>
                <p className="mt-3 whitespace-pre-line font-mono text-xs text-valky-silver">
                  {product.changelog}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col justify-center lg:sticky lg:top-24 lg:self-start">
          <div className="mb-6 hidden lg:flex lg:items-center lg:gap-4">
            <h1 className="text-3xl font-bold uppercase tracking-wide text-valky-white">
              {product.name}
            </h1>
            <ProductStatusBadge status={product.status} />
          </div>
          <ProductCheckout product={product} payment={payment} />

          <div className="mt-8 border border-[var(--valky-border)] p-4 text-xs text-valky-muted leading-relaxed">
            Al comprar aceptas que recibes una licencia digital para uso personal. Consulta los{" "}
            <Link href="/terminos" className="text-valky-red hover:underline">
              términos
            </Link>
            .
          </div>
        </div>
      </div>
    </div>
  );
}
