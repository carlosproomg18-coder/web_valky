import Link from "next/link";
import type { Product } from "@/data/products";
import { formatPrice, getLowestPlan, hasMultiplePlans } from "@/data/products";
import { ProductImage } from "@/components/ProductImage";

type Props = {
  product: Product;
};

export function ProductCard({ product }: Props) {
  const lowest = getLowestPlan(product);
  const multiple = hasMultiplePlans(product);

  return (
    <article className="valky-card group flex flex-col overflow-hidden p-0 transition-all duration-300 hover:border-valky-red/50 hover:shadow-[0_0_32px_var(--valky-glow)]">
      <Link href={`/producto/${product.slug}`} className="relative block aspect-[16/10] w-full">
        <ProductImage
          src={product.image}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 100vw, 400px"
          className="transition-transform duration-300 group-hover:scale-[1.02]"
        />
        {product.badge && (
          <span className="absolute left-3 top-3 z-10 bg-valky-red px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-valky-white">
            {product.badge}
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-6">
        <h3 className="text-xl font-bold uppercase tracking-wide text-valky-white group-hover:text-valky-red transition-colors">
          <Link href={`/producto/${product.slug}`}>{product.name}</Link>
        </h3>

        <p className="mt-2 flex-1 text-sm leading-relaxed text-valky-muted">
          {product.description}
        </p>

        <ul className="mt-4 space-y-1">
          {product.features.slice(0, 2).map((f) => (
            <li key={f} className="flex items-center gap-2 text-xs text-valky-silver">
              <span className="text-valky-red">▸</span>
              {f}
            </li>
          ))}
        </ul>

        <div className="mt-6 flex items-center justify-between gap-4 border-t border-[var(--valky-border)] pt-4">
          <div>
            {multiple && (
              <p className="text-[10px] uppercase tracking-widest text-valky-muted mb-0.5">
                Desde
              </p>
            )}
            <span className="text-2xl font-bold text-valky-white">
              {formatPrice(lowest.price, lowest.currency)}
            </span>
            {multiple && (
              <p className="text-[10px] text-valky-red mt-0.5">Varias duraciones</p>
            )}
          </div>
          <Link href={`/producto/${product.slug}`} className="valky-btn-primary text-xs px-4 py-2">
            Ver
          </Link>
        </div>
      </div>
    </article>
  );
}
