import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-24 text-center">
      <h1 className="text-4xl font-bold text-valky-white">404</h1>
      <p className="mt-4 text-valky-muted">Página no encontrada</p>
      <Link href="/" className="valky-btn-primary mt-8 inline-flex">
        Inicio
      </Link>
    </div>
  );
}
