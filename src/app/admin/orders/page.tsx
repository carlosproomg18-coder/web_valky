import Link from "next/link";
import { checkIsAdmin } from "@/app/actions";
import { formatPrice } from "@/data/products";
import { getManualPaymentAssetById } from "@/lib/payments";
import { getOrders } from "@/lib/orders";
import { redirect } from "next/navigation";
import { ConfirmCryptoButton } from "./ConfirmCryptoButton";

export const dynamic = "force-dynamic";

export const metadata = { title: "Pedidos" };

function statusLabel(status: string) {
  if (status === "paid") return "Pagado";
  if (status === "pending") return "Pendiente";
  return status;
}

function methodLabel(method: string, assetId: string | null) {
  if (method === "paypal") return "Tarjeta (PayPal)";
  const asset = assetId ? getManualPaymentAssetById(assetId) : null;
  if (method === "transfer") return asset?.label ?? "Transferencia";
  return asset?.label ?? "Crypto";
}

export default async function AdminOrdersPage() {
  const isAdmin = await checkIsAdmin();
  if (!isAdmin) redirect("/admin");

  const orders = await getOrders(200);

  return (
    <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--valky-border)] pb-6 mb-8">
        <div>
          <h1 className="text-3xl font-bold uppercase tracking-widest text-valky-white">
            Pedidos
          </h1>
          <p className="mt-1 text-sm text-valky-muted">
            Tarjeta (auto) · Crypto / Binance / Nu (confirmar manualmente).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/admin/verificar" className="valky-btn-primary text-xs px-4 py-2">
            Verificar ID
          </Link>
          <Link href="/admin/dashboard" className="valky-btn-ghost text-xs px-4 py-2">
            ← Productos
          </Link>
        </div>
      </div>

      {orders.length === 0 ? (
        <div className="valky-card p-12 text-center text-valky-muted">
          Aún no hay pedidos.
        </div>
      ) : (
        <div className="overflow-x-auto border border-[var(--valky-border)]">
          <table className="w-full text-left text-sm">
            <thead className="bg-valky-panel text-xs uppercase tracking-wider text-valky-muted">
              <tr>
                <th className="px-4 py-3">ID pedido</th>
                <th className="px-4 py-3">Estado</th>
                <th className="px-4 py-3">Método</th>
                <th className="px-4 py-3">Fecha</th>
                <th className="px-4 py-3">Producto</th>
                <th className="px-4 py-3">Importe</th>
                <th className="px-4 py-3">Referencia</th>
                <th className="px-4 py-3">Acción</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr
                  key={o.id}
                  className="border-t border-[var(--valky-border)] hover:bg-valky-panel/30"
                >
                  <td className="px-4 py-3 font-mono text-valky-red font-bold select-all whitespace-nowrap">
                    {o.ticketId}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <span
                      className={
                        o.status === "paid"
                          ? "text-green-400"
                          : o.status === "pending"
                            ? "text-amber-400"
                            : "text-valky-muted"
                      }
                    >
                      {statusLabel(o.status)}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-valky-silver text-xs">
                    {methodLabel(o.paymentMethod, o.cryptoAsset)}
                  </td>
                  <td className="px-4 py-3 text-valky-muted whitespace-nowrap text-xs">
                    {new Date(o.createdAt).toLocaleString("es-ES")}
                  </td>
                  <td className="px-4 py-3 text-valky-white">
                    {o.productName}
                    <span className="block text-xs text-valky-muted">{o.planLabel}</span>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {formatPrice(o.amount, o.currency === "usd" ? "usd" : "eur")}
                  </td>
                  <td className="px-4 py-3 text-xs text-valky-muted max-w-[140px] truncate">
                    {o.cryptoTxHash ?? o.customerEmail ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    {(o.paymentMethod === "crypto" || o.paymentMethod === "transfer") &&
                    o.status === "pending" ? (
                      <ConfirmCryptoButton orderId={o.id} />
                    ) : (
                      <span className="text-valky-muted text-xs">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
