"use client";

import { useState } from "react";
import type { Product, ProductPlan } from "@/data/products";
import { formatPrice, getProductPlans } from "@/data/products";
import type { ManualPaymentAsset, PaymentCategory, PaymentConfig } from "@/lib/payments";
import { PaymentMethodsBadges } from "@/components/PaymentMethodsBadges";

type Props = {
  product: Product;
  payment: PaymentConfig;
};

function defaultCategory(payment: PaymentConfig): PaymentCategory {
  if (payment.cryptoEnabled) return "crypto";
  if (payment.cardEnabled) return "card";
  if (payment.transferEnabled) return "transfer";
  return "card";
}

export function ProductCheckout({ product, payment }: Props) {
  const plans = getProductPlans(product);
  const [selectedPlanId, setSelectedPlanId] = useState(plans[0].id);
  const [category, setCategory] = useState<PaymentCategory>(() => defaultCategory(payment));
  const [manualAssetId, setManualAssetId] = useState(() => {
    if (payment.cryptoEnabled) return payment.defaultCryptoAssetId;
    if (payment.transferEnabled) return payment.defaultTransferAssetId;
    return "";
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) ?? plans[0];

  const manualAssets: ManualPaymentAsset[] =
    category === "crypto"
      ? payment.cryptoAssets
      : category === "transfer"
        ? payment.transferAssets
        : [];

  const noPayments =
    !payment.cardEnabled && !payment.cryptoEnabled && !payment.transferEnabled;

  function onCategoryChange(next: PaymentCategory) {
    setCategory(next);
    if (next === "crypto" && payment.cryptoAssets[0]) {
      setManualAssetId(payment.defaultCryptoAssetId || payment.cryptoAssets[0].id);
    }
    if (next === "transfer" && payment.transferAssets[0]) {
      setManualAssetId(payment.defaultTransferAssetId || payment.transferAssets[0].id);
    }
  }

  async function handleManualCheckout() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          planId: selectedPlan.id,
          assetId: manualAssetId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al crear el pedido");
      if (data.url) window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error desconocido");
      setLoading(false);
    }
  }

  async function handleCardCheckout() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          planId: selectedPlan.id,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Error al iniciar el pago");
      if (data.url) window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error desconocido");
      setLoading(false);
    }
  }

  function handleCheckout() {
    if (category === "card") return handleCardCheckout();
    return handleManualCheckout();
  }

  const categoryCount =
    (payment.cardEnabled ? 1 : 0) +
    (payment.cryptoEnabled ? 1 : 0) +
    (payment.transferEnabled ? 1 : 0);

  return (
    <div className="flex flex-col gap-6">
      {plans.length > 1 && (
        <div>
          <p className="text-sm uppercase tracking-widest text-valky-muted mb-3">
            Elige duración
          </p>
          <div className="space-y-2" role="radiogroup" aria-label="Duración">
            {plans.map((plan) => (
              <PlanOption
                key={plan.id}
                plan={plan}
                productName={product.name}
                selected={selectedPlanId === plan.id}
                onSelect={() => setSelectedPlanId(plan.id)}
              />
            ))}
          </div>
        </div>
      )}

      {payment.acceptedMethods.length > 0 && (
        <div className="border border-[var(--valky-border)] bg-valky-panel/30 p-4">
          <p className="text-xs uppercase tracking-widest text-valky-muted mb-3">
            Métodos aceptados
          </p>
          <PaymentMethodsBadges methods={payment.acceptedMethods} />
        </div>
      )}

      {categoryCount > 1 && (
        <div>
          <p className="text-sm uppercase tracking-widest text-valky-muted mb-3">
            Cómo quieres pagar
          </p>
          <div
            className={`grid gap-2 ${
              categoryCount === 3 ? "grid-cols-3" : "grid-cols-2"
            }`}
          >
            {payment.cardEnabled && (
              <CategoryButton
                label="Tarjeta"
                sub="Visa · MC · Amex"
                active={category === "card"}
                onClick={() => onCategoryChange("card")}
              />
            )}
            {payment.cryptoEnabled && (
              <CategoryButton
                label="Crypto"
                sub="USDT · LTC"
                active={category === "crypto"}
                onClick={() => onCategoryChange("crypto")}
              />
            )}
            {payment.transferEnabled && (
              <CategoryButton
                label="Transferencia"
                sub="Binance · Nu"
                active={category === "transfer"}
                onClick={() => onCategoryChange("transfer")}
              />
            )}
          </div>
        </div>
      )}

      {manualAssets.length > 0 && (
        <div>
          <p className="text-sm uppercase tracking-widest text-valky-muted mb-3">
            {category === "crypto" ? "Criptomoneda" : "Cuenta"}
          </p>
          <div className="space-y-2">
            {manualAssets.map((asset) => (
              <ManualAssetOption
                key={asset.id}
                asset={asset}
                selected={manualAssetId === asset.id}
                onSelect={() => setManualAssetId(asset.id)}
              />
            ))}
          </div>
        </div>
      )}

      <div>
        <p className="text-sm uppercase tracking-widest text-valky-muted">Total</p>
        <p className="mt-1 text-5xl font-bold text-valky-white">
          {formatPrice(selectedPlan.price, selectedPlan.currency)}
        </p>
        <p className="mt-2 text-sm text-valky-muted">{selectedPlan.label}</p>
      </div>

      <div className="flex flex-col gap-2">
        {noPayments ? (
          <p className="text-sm text-valky-red text-center">
            Configura wallets o PayPal en el servidor (.env.local).
          </p>
        ) : (
          <button
            type="button"
            onClick={handleCheckout}
            disabled={loading || (category !== "card" && !manualAssetId)}
            className="valky-btn-primary w-full disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading
              ? "Preparando…"
              : category === "card"
                ? `Pagar con tarjeta — ${selectedPlan.label}`
                : category === "crypto"
                  ? `Pagar con crypto — ${selectedPlan.label}`
                  : `Pagar por transferencia — ${selectedPlan.label}`}
          </button>
        )}
        {error && (
          <p className="text-sm text-valky-red" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

function CategoryButton({
  label,
  sub,
  active,
  onClick,
}: {
  label: string;
  sub: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`border px-2 py-3 text-center transition-colors ${
        active
          ? "border-valky-red bg-valky-red/10 text-valky-white"
          : "border-[var(--valky-border)] text-valky-muted hover:border-valky-muted"
      }`}
    >
      <span className="block text-xs font-bold uppercase tracking-wider">{label}</span>
      <span className="mt-1 block text-[10px] text-valky-muted leading-tight">{sub}</span>
    </button>
  );
}

function PlanOption({
  plan,
  productName,
  selected,
  onSelect,
}: {
  plan: ProductPlan;
  productName: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center justify-between gap-4 border px-4 py-3 transition-colors ${
        selected
          ? "border-valky-red bg-valky-red/10"
          : "border-[var(--valky-border)] bg-valky-black/40 hover:border-valky-muted"
      }`}
    >
      <span className="flex items-center gap-3">
        <input
          type="radio"
          name="plan"
          checked={selected}
          onChange={onSelect}
          className="accent-valky-red"
          aria-label={`${productName} — ${plan.label}`}
        />
        <span className="font-semibold uppercase tracking-wide text-valky-white text-sm">
          {plan.label}
        </span>
      </span>
      <span className="font-bold text-valky-white whitespace-nowrap">
        {formatPrice(plan.price, plan.currency)}
      </span>
    </label>
  );
}

function ManualAssetOption({
  asset,
  selected,
  onSelect,
}: {
  asset: ManualPaymentAsset;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-3 border px-4 py-2 transition-colors ${
        selected
          ? "border-valky-red bg-valky-red/10"
          : "border-[var(--valky-border)] bg-valky-black/40"
      }`}
    >
      <input
        type="radio"
        name="manual-asset"
        checked={selected}
        onChange={onSelect}
        className="accent-valky-red"
      />
      <span className="text-sm font-semibold text-valky-white">
        {asset.label}{" "}
        <span className="text-valky-muted font-normal">· {asset.network}</span>
      </span>
    </label>
  );
}
