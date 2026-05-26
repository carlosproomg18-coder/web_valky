import Link from "next/link";
import { checkIsAdmin } from "@/app/actions";
import { redirect } from "next/navigation";
import { TicketLookup } from "./TicketLookup";

export const dynamic = "force-dynamic";

export const metadata = { title: "Verificar ID | Admin" };

export default async function AdminVerifyPage() {
  const isAdmin = await checkIsAdmin();
  if (!isAdmin) redirect("/admin");

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--valky-border)] pb-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold uppercase tracking-widest text-valky-white">
            Verificar ID
          </h1>
          <p className="mt-1 text-sm text-valky-muted">
            El cliente pega su ID en Discord. Pégalo aquí para ver quién compró, qué plan
            pagó y si sigue activo.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/orders" className="valky-btn-ghost text-xs px-4 py-2">
            Pedidos
          </Link>
          <Link href="/admin/dashboard" className="valky-btn-ghost text-xs px-4 py-2">
            Productos
          </Link>
        </div>
      </div>

      <TicketLookup />
    </div>
  );
}
