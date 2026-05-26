"use client";

import { useEffect, useState } from "react";

type OrderInfo = {
  productName: string;
  planLabel: string | null;
  ticketId: string;
  customerEmail: string | null;
  emailed?: boolean;
};

export function SuccessContent({
  sessionId,
  discordUrl,
}: {
  sessionId?: string;
  discordUrl?: string | null;
}) {
  const [order, setOrder] = useState<OrderInfo | null>(null);
  const [error, setError] = useState<string | null>(
    sessionId ? null : "No se encontró la sesión de pago."
  );
  const [loading, setLoading] = useState(!!sessionId);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!sessionId) return;

    fetch(`/api/order?session_id=${encodeURIComponent(sessionId)}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) setError(data.error);
        else setOrder(data);
      })
      .catch(() => setError("No pudimos cargar tu pedido. Contacta soporte en Discord."))
      .finally(() => setLoading(false));
  }, [sessionId]);

  async function copyId() {
    if (!order?.ticketId) return;
    await navigator.clipboard.writeText(order.ticketId);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return <p className="mt-6 text-valky-muted">Confirmando tu pago…</p>;
  }

  if (error) {
    return <p className="mt-6 text-sm text-valky-muted">{error}</p>;
  }

  if (!order) return null;

  return (
    <div className="mt-6 text-left space-y-6">
      <div className="text-sm text-valky-muted">
        <p>
          Producto: <span className="text-valky-white font-semibold">{order.productName}</span>
        </p>
        {order.planLabel && (
          <p className="mt-1">
            Plan: <span className="text-valky-silver">{order.planLabel}</span>
          </p>
        )}
      </div>

      <div className="border border-valky-red/50 bg-valky-black p-5 text-center">
        <p className="text-xs uppercase tracking-widest text-valky-muted">
          Tu ID de pedido
        </p>
        <p className="mt-3 font-mono text-2xl text-valky-red tracking-wider select-all">
          {order.ticketId}
        </p>
        <button
          type="button"
          onClick={copyId}
          className="valky-btn-ghost mt-4 text-xs px-4 py-2 mx-auto"
        >
          {copied ? "¡Copiado!" : "Copiar ID"}
        </button>
      </div>

      <div className="border border-[var(--valky-border)] bg-valky-panel/40 p-5">
        <h2 className="text-sm font-bold uppercase tracking-widest text-valky-white mb-3">
          Cómo recibir tu cheat
        </h2>
        <ol className="space-y-2 text-sm text-valky-silver list-decimal list-inside">
          <li>Copia el ID de pedido de arriba</li>
          <li>
            {discordUrl ? (
              <>
                Entra a{" "}
                <a
                  href={discordUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-valky-red font-semibold hover:underline"
                >
                  nuestro Discord
                </a>
              </>
            ) : (
              "Entra a nuestro Discord"
            )}
          </li>
          <li>Abre un ticket de compra / soporte</li>
          <li>Pega el ID y espera respuesta del staff</li>
          <li>Te enviaremos el cheat y la instalación</li>
        </ol>
      </div>

      {order.customerEmail && (
        <p className="text-xs text-valky-muted text-center">
          {order.emailed
            ? `También enviamos este ID a ${order.customerEmail}`
            : `Email de compra: ${order.customerEmail}`}
        </p>
      )}

      <p className="text-xs text-valky-muted text-center">
        Este ID solo sirve si aparece en nuestro sistema tras tu pago. No compartas pagos
        sin ticket.
      </p>
    </div>
  );
}
