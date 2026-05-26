"use client";

import { useState, useTransition } from "react";
import { lookupTicketForStaff } from "@/app/actions";
import type { StaffTicketLookup } from "@/lib/ticket-lookup";
import { formatPrice } from "@/data/products";

function DetailRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 border-b border-[var(--valky-border)] py-3 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs uppercase tracking-wider text-valky-muted">{label}</span>
      <span className="text-sm text-valky-white text-right sm:max-w-[60%] break-all">{value}</span>
    </div>
  );
}

export function TicketLookup() {
  const [input, setInput] = useState("");
  const [result, setResult] = useState<StaffTicketLookup | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);
    startTransition(async () => {
      const data = await lookupTicketForStaff(input);
      setResult(data);
    });
  }

  const found = result?.found === true ? result : null;

  return (
    <div className="space-y-8">
      <form onSubmit={handleSubmit} className="valky-card p-6 space-y-4">
        <label htmlFor="ticket-id" className="block text-sm font-medium text-valky-silver">
          ID de pedido del cliente
        </label>
        <p className="text-xs text-valky-muted">
          Pega el ID que el cliente envió en el ticket de Discord (ej.{" "}
          <span className="font-mono text-valky-red">VLKY-8F2A-91BC</span>).
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="ticket-id"
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="VLKY-XXXX-XXXX"
            className="flex-1 rounded border border-[var(--valky-border)] bg-valky-panel px-4 py-3 font-mono text-sm text-valky-white placeholder:text-valky-muted focus:border-valky-red focus:outline-none uppercase"
            autoComplete="off"
            spellCheck={false}
          />
          <button
            type="submit"
            disabled={isPending || !input.trim()}
            className="valky-btn-primary text-xs px-6 py-3 disabled:opacity-50"
          >
            {isPending ? "Buscando…" : "Verificar"}
          </button>
        </div>
      </form>

      {result && !result.found && (
        <div className="valky-card border-red-500/30 p-6 text-center">
          <p className="text-sm font-medium text-red-400">{result.error}</p>
        </div>
      )}

      {found && (
        <div className="valky-card overflow-hidden">
          <div
            className={`px-6 py-4 text-center text-sm font-bold uppercase tracking-wider ${
              found.status === "pending"
                ? "bg-amber-500/10 text-amber-400"
                : found.isExpired
                  ? "bg-amber-500/10 text-amber-400"
                  : "bg-valky-red/10 text-valky-red"
            }`}
          >
            {found.status === "pending"
              ? "Pago cripto pendiente — confirma en Pedidos antes de entregar"
              : found.isExpired
                ? "Pedido encontrado — plan expirado"
                : "Pedido válido — listo para entregar"}
          </div>

          <div className="px-6 pb-6">
            <p className="mt-4 text-center font-mono text-2xl font-bold text-valky-red select-all">
              {found.ticketId}
            </p>

            <div className="mt-6">
              <DetailRow
                label="Estado"
                value={
                  found.status === "paid"
                    ? "Pagado"
                    : found.status === "pending"
                      ? "Pendiente (cripto)"
                      : found.status
                }
              />
              <DetailRow
                label="Método"
                value={
                  found.paymentMethod === "paypal"
                    ? "Tarjeta (PayPal · Visa / MC / Amex)"
                    : found.paymentMethod === "transfer"
                      ? `Transferencia (${found.cryptoAsset ?? "—"})`
                      : `Crypto (${found.cryptoAsset ?? "—"})`
                }
              />
              <DetailRow label="Email del comprador" value={found.customerEmail ?? "—"} />
              {found.cryptoTxHash && (
                <DetailRow
                  label="Hash TX"
                  value={
                    <span className="font-mono text-xs">{found.cryptoTxHash}</span>
                  }
                />
              )}
              <DetailRow label="Producto" value={found.productName} />
              <DetailRow label="Plan / duración" value={found.planLabel} />
              <DetailRow
                label="Días del plan"
                value={
                  found.planDays != null && found.planDays > 0
                    ? `${found.planDays} días`
                    : "Sin caducidad definida"
                }
              />
              <DetailRow
                label="Precio pagado"
                value={formatPrice(
                  found.amount,
                  found.currency === "usd" ? "usd" : "eur"
                )}
              />
              <DetailRow
                label="Fecha de compra"
                value={new Date(found.purchasedAt).toLocaleString("es-ES", {
                  dateStyle: "medium",
                  timeStyle: "short",
                })}
              />
              {found.expiresAt && (
                <>
                  <DetailRow
                    label="Vence el"
                    value={new Date(found.expiresAt).toLocaleString("es-ES", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  />
                  <DetailRow
                    label="Días restantes"
                    value={
                      found.isExpired
                        ? "0 (expirado)"
                        : `${found.daysRemaining ?? 0} días`
                    }
                  />
                </>
              )}
              <DetailRow label="ID interno" value={found.orderId} />
              <DetailRow
                label="Referencia de pago"
                value={
                  <span className="font-mono text-xs text-valky-muted">
                    {found.stripeSessionId}
                  </span>
                }
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
