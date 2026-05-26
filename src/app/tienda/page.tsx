import { ProductCard } from "@/components/ProductCard";
import { getProducts } from "@/data/products-server";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tienda",
};

export default async function TiendaPage() {
  const products = await getProducts();
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="mb-12">
        <h1 className="text-3xl font-bold uppercase tracking-widest text-valky-white">Tienda</h1>
        <p className="mt-2 text-valky-muted">
          Todos los productos incluyen licencia digital y soporte. Pago seguro vía PayPal.
        </p>
      </div>
      <div className="grid gap-6 sm:grid-cols-2">
        {products.map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
      </div>
    </div>
  );
}
