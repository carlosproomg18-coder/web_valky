"use client";

import { useState } from "react";

type Props = {
  productId: string;
  label?: string;
};

export function CheckoutButton({ productId, label = "Comprar ahora" }: Props) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleCheckout() {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error ?? "Error al iniciar el pago");
      }

      if (data.url) {
        window.location.href = data.url;
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error desconocido");
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={handleCheckout}
        disabled={loading}
        className="valky-btn-primary w-full disabled:opacity-60 disabled:cursor-not-allowed"
      >
        {loading ? "Redirigiendo a PayPal…" : label}
      </button>
      {error && (
        <p className="text-sm text-valky-red" role="alert">
          {error}
        </p>
      )}
      <p className="text-xs text-valky-muted text-center">
        Tarjeta · Apple Pay · Google Pay · Link
      </p>
    </div>
  );
}
