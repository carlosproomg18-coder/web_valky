export type PaymentCategory = "card" | "crypto" | "transfer";

export type ManualPaymentAsset = {
  id: string;
  category: "crypto" | "transfer";
  label: string;
  network: string;
  symbol: string;
  /** Wallet, Binance Pay ID, CVU, alias, etc. */
  address: string;
  instructions: string | null;
};

export type AcceptedMethod = {
  id: string;
  label: string;
  category: PaymentCategory;
};

export type PaymentConfig = {
  cardEnabled: boolean;
  cryptoEnabled: boolean;
  transferEnabled: boolean;
  manualEnabled: boolean;
  cryptoAssets: ManualPaymentAsset[];
  transferAssets: ManualPaymentAsset[];
  defaultCryptoAssetId: string;
  defaultTransferAssetId: string;
  orderExpiryHours: number;
  acceptedMethods: AcceptedMethod[];
};

function readManualAsset(
  id: string,
  category: "crypto" | "transfer",
  label: string,
  network: string,
  symbol: string,
  addressEnv: string,
  instructionsEnv?: string
): ManualPaymentAsset | null {
  const address = process.env[addressEnv]?.trim();
  if (!address) return null;
  const instructions = process.env[instructionsEnv ?? ""]?.trim() || null;
  return { id, category, label, network, symbol, address, instructions };
}

export function getCryptoAssets(): ManualPaymentAsset[] {
  return [
    readManualAsset(
      "usdt_trc20",
      "crypto",
      "USDT",
      "TRC-20 (Tron)",
      "USDT",
      "CRYPTO_USDT_TRC20_ADDRESS",
      "CRYPTO_USDT_INSTRUCTIONS"
    ),
    readManualAsset(
      "ltc",
      "crypto",
      "Litecoin",
      "Litecoin",
      "LTC",
      "CRYPTO_LTC_ADDRESS",
      "CRYPTO_LTC_INSTRUCTIONS"
    ),
  ].filter((a): a is ManualPaymentAsset => a !== null);
}

export function getTransferAssets(): ManualPaymentAsset[] {
  return [
    readManualAsset(
      "binance",
      "transfer",
      "Binance",
      "Binance Pay / transferencia",
      "BINANCE",
      "TRANSFER_BINANCE_PAY_ID",
      "TRANSFER_BINANCE_INSTRUCTIONS"
    ),
    readManualAsset(
      "nu",
      "transfer",
      "Nu",
      "Nu / Nubank (Argentina)",
      "NU",
      "TRANSFER_NU_CVU",
      "TRANSFER_NU_INSTRUCTIONS"
    ),
  ].filter((a): a is ManualPaymentAsset => a !== null);
}

export function getManualPaymentAssetById(id: string): ManualPaymentAsset | null {
  return [...getCryptoAssets(), ...getTransferAssets()].find((a) => a.id === id) ?? null;
}

/** @deprecated use getManualPaymentAssetById */
export function getCryptoAssetById(id: string): ManualPaymentAsset | null {
  return getCryptoAssets().find((a) => a.id === id) ?? null;
}

export function getPaymentConfig(): PaymentConfig {
  const cryptoAssets = getCryptoAssets();
  const transferAssets = getTransferAssets();

  const defaultCrypto =
    process.env.CRYPTO_DEFAULT_ASSET?.trim() || cryptoAssets[0]?.id || "usdt_trc20";
  const defaultCryptoAssetId = cryptoAssets.some((a) => a.id === defaultCrypto)
    ? defaultCrypto
    : (cryptoAssets[0]?.id ?? defaultCrypto);

  const defaultTransfer =
    process.env.TRANSFER_DEFAULT_ASSET?.trim() || transferAssets[0]?.id || "binance";
  const defaultTransferAssetId = transferAssets.some((a) => a.id === defaultTransfer)
    ? defaultTransfer
    : (transferAssets[0]?.id ?? defaultTransfer);

  // PayPal Checkout permite pagar con tarjeta (Visa/MC/Amex) sin cuenta PayPal.
  const paypalDisabled = process.env.NEXT_PUBLIC_ENABLE_PAYPAL === "false";
  const cardEnabled =
    !paypalDisabled &&
    Boolean(process.env.PAYPAL_CLIENT_ID?.trim()) &&
    Boolean(process.env.PAYPAL_CLIENT_SECRET?.trim());

  const expiryRaw = Number(process.env.CRYPTO_ORDER_EXPIRY_HOURS ?? "24");
  const orderExpiryHours =
    Number.isFinite(expiryRaw) && expiryRaw > 0 ? expiryRaw : 24;

  const acceptedMethods: AcceptedMethod[] = [];
  if (cardEnabled) {
    acceptedMethods.push(
      { id: "visa", label: "Visa", category: "card" },
      { id: "mastercard", label: "Mastercard", category: "card" },
      { id: "amex", label: "American Express", category: "card" }
    );
  }
  for (const a of cryptoAssets) {
    acceptedMethods.push({ id: a.id, label: a.label, category: "crypto" });
  }
  for (const a of transferAssets) {
    acceptedMethods.push({ id: a.id, label: a.label, category: "transfer" });
  }

  return {
    cardEnabled,
    cryptoEnabled: cryptoAssets.length > 0,
    transferEnabled: transferAssets.length > 0,
    manualEnabled: cryptoAssets.length > 0 || transferAssets.length > 0,
    cryptoAssets,
    transferAssets,
    defaultCryptoAssetId,
    defaultTransferAssetId,
    orderExpiryHours,
    acceptedMethods,
  };
}

export function manualAmountFromPlan(
  asset: ManualPaymentAsset,
  price: number,
  currency: string
): { amount: number; display: string; note: string } {
  if (asset.id === "usdt_trc20" && currency === "usd") {
    return {
      amount: price,
      display: `${price} USDT`,
      note: "Envía la cantidad exacta en USDT por red TRC-20.",
    };
  }
  if (asset.id === "ltc") {
    return {
      amount: price,
      display: `${price} USD en LTC`,
      note: "Envía el equivalente en Litecoin al tipo de cambio del momento. Cantidad exacta acordada con soporte si hay duda.",
    };
  }
  if (asset.category === "transfer") {
    return {
      amount: price,
      display: formatFiatDisplay(price, currency),
      note:
        asset.instructions ??
        `Transfiere el importe exacto por ${asset.label}. Incluye tu ID de pedido en el concepto si puedes.`,
    };
  }
  return {
    amount: price,
    display: `${price} ${currency.toUpperCase()}`,
    note: asset.instructions ?? "Envía el importe exacto indicado.",
  };
}

function formatFiatDisplay(price: number, currency: string): string {
  if (currency === "usd") return `$${price} USD`;
  if (currency === "eur") return `€${price} EUR`;
  return `${price} ${currency.toUpperCase()}`;
}

/** @deprecated */
export type CryptoAsset = ManualPaymentAsset;

/** @deprecated */
export function cryptoAmountFromPlan(price: number, currency: string) {
  return manualAmountFromPlan(
    getCryptoAssets()[0] ?? {
      id: "usdt_trc20",
      category: "crypto",
      label: "USDT",
      network: "TRC-20",
      symbol: "USDT",
      address: "",
      instructions: null,
    },
    price,
    currency
  );
}
