"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type PagoData = {
  orderId: string;
  ticketId: string;
  status: string;
  paymentMethod: string;
  productName: string;
  planLabel: string;
  amountDisplay: string;
  amountNote: string;
  asset: {
    label: string;
    network: string;
    symbol: string;
    address: string;
    instructions: string | null;
    category: string;
  };
  cryptoTxHash: string | null;
  expiresInHours: number;
  discordUrl: string | null;
};

export function CryptoPaymentPage({ orderId }: { orderId: string }) {
  const [data, setData] = useState<PagoData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [txHash, setTxHash] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/pago/${orderId}`)
      .then((r) => r.json())
      .then((json) => {
        if (json.error) setError(json.error);
        else {
          setData(json);
          if (json.cryptoTxHash) setSubmitted(true);
        }
      })
      .catch(() => setError("No se pudo cargar el pedido"));
  }, [orderId]);

  async function copyText(text: string, key: string) {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  }

  async function handleSubmitPaid() {
    if (!data) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/crypto/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderId: data.orderId,
          txHash: txHash.trim() || undefined,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Error");
      setSubmitted(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error al enviar");
    } finally {
      setSubmitting(false);
    }
  }

  if (error && !data) {
    return <p className="mt-8 text-center text-valky-muted">{error}</p>;
  }

  if (!data) {
    return <p className="mt-8 text-center text-valky-muted">Cargando instrucciones…</p>;
  }

  const isPaid = data.status === "paid";
  const isTransfer = data.paymentMethod === "transfer" || data.asset.category === "transfer";
  const destLabel = isTransfer ? "Destino (ID / CVU / cuenta)" : "Dirección wallet";

  return (
    <div className="mt-8 space-y-6 text-left">
      <div className="text-sm text-valky-muted">
        <p>
          Producto: <span className="text-valky-white font-semibold">{data.productName}</span>
        </p>
        <p className="mt-1">
          Plan: <span className="text-valky-silver">{data.planLabel}</span>
        </p>
        <p className="mt-1">
          Método:{" "}
          <span className="text-valky-silver">
            {data.asset.label} · {data.asset.network}
          </span>
        </p>
      </div>

      <div className="border border-valky-red/50 bg-valky-black p-5 text-center">
        <p className="text-xs uppercase tracking-widest text-valky-muted">Tu ID de pedido</p>
        <p className="mt-2 font-mono text-2xl text-valky-red select-all">{data.ticketId}</p>
        <button
          type="button"
          onClick={() => copyText(data.ticketId, "id")}
          className="valky-btn-ghost mt-3 text-xs px-4 py-2"
        >
          {copied === "id" ? "¡Copiado!" : "Copiar ID"}
        </button>
        <p className="mt-3 text-xs text-valky-muted">
          Incluye este ID en el memo, concepto o mensaje del pago
        </p>
      </div>

      {isPaid ? (
        <div className="border border-green-500/40 bg-green-500/10 p-5 text-center">
          <p className="text-sm font-bold uppercase text-green-400">Pago confirmado</p>
          <p className="mt-2 text-sm text-valky-silver">
            Abre ticket en Discord con tu ID.
          </p>
          {data.discordUrl && (
            <a
              href={data.discordUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="valky-btn-primary mt-4 inline-flex text-xs"
            >
              Ir a Discord
            </a>
          )}
        </div>
      ) : (
        <>
          <div className="valky-card p-5 space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-widest text-valky-white">
              {isTransfer ? "Realiza la transferencia" : "Envía el pago"}
            </h2>
            <ol className="list-decimal list-inside space-y-2 text-sm text-valky-silver">
              <li>
                Importe exacto:{" "}
                <strong className="text-valky-white">{data.amountDisplay}</strong>
              </li>
              <li>
                {isTransfer ? "A la cuenta indicada abajo" : "A la wallet indicada abajo"}
              </li>
              <li>Copia el ID de pedido en el concepto / mensaje</li>
              <li>Pulsa «Ya he pagado»</li>
            </ol>
            {data.asset.instructions && (
              <p className="text-xs text-amber-200/90 border border-amber-500/20 bg-amber-500/5 p-3">
                {data.asset.instructions}
              </p>
            )}
            <p className="text-xs text-valky-muted">{data.amountNote}</p>

            <div className="border border-[var(--valky-border)] bg-valky-panel/50 p-4">
              <p className="text-xs uppercase text-valky-muted">{destLabel}</p>
              <p className="mt-2 font-mono text-sm text-valky-white break-all select-all">
                {data.asset.address}
              </p>
              <button
                type="button"
                onClick={() => copyText(data.asset.address, "addr")}
                className="valky-btn-ghost mt-3 text-xs px-3 py-1.5"
              >
                {copied === "addr" ? "¡Copiado!" : "Copiar"}
              </button>
            </div>
          </div>

          {!submitted ? (
            <div className="space-y-3">
              <label className="block text-xs uppercase text-valky-muted">
                {isTransfer ? "Nº de operación / comprobante (opcional)" : "Hash TX (opcional)"}
              </label>
              <input
                type="text"
                value={txHash}
                onChange={(e) => setTxHash(e.target.value)}
                placeholder={isTransfer ? "ID de transferencia Binance / Nu" : "TXID blockchain"}
                className="w-full rounded border border-[var(--valky-border)] bg-valky-panel px-3 py-2 text-sm text-valky-white"
              />
              <button
                type="button"
                onClick={handleSubmitPaid}
                disabled={submitting}
                className="valky-btn-primary w-full disabled:opacity-50"
              >
                {submitting ? "Enviando…" : "Ya he pagado"}
              </button>
            </div>
          ) : (
            <div className="border border-amber-500/30 bg-amber-500/10 p-5 text-center">
              <p className="text-sm font-bold uppercase text-amber-400">
                Esperando confirmación del staff
              </p>
              <p className="mt-2 text-xs text-valky-muted">
                Revisamos tu {isTransfer ? "transferencia" : "pago"} y te atendemos en Discord con
                el ID <span className="font-mono text-valky-red">{data.ticketId}</span>.
              </p>
              {data.discordUrl && (
                <a
                  href={data.discordUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="valky-btn-ghost mt-4 inline-flex text-xs"
                >
                  Discord
                </a>
              )}
            </div>
          )}

          <p className="text-xs text-center text-valky-muted">
            Caduca en ~{data.expiresInHours}h si no se confirma.
          </p>
        </>
      )}

      <Link href="/tienda" className="valky-btn-ghost block text-center text-xs">
        Volver a la tienda
      </Link>
    </div>
  );
}
