import Link from "next/link";

export const metadata = { title: "Pago cancelado" };

export default function CanceladoPage() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center sm:px-6">
      <div className="valky-card p-8">
        <h1 className="text-2xl font-bold uppercase text-valky-white">Pago cancelado</h1>
        <p className="mt-4 text-valky-muted">
          No se realizó ningún cargo. Puedes volver a la tienda cuando quieras.
        </p>
        <Link href="/tienda" className="valky-btn-primary mt-8 inline-flex">
          Volver a la tienda
        </Link>
      </div>
    </div>
  );
}
