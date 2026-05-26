// PayPal redirect-based checkout helpers (Orders v2).
// Usamos el SDK oficial del servidor para crear/capturar órdenes.

import { randomUUID } from "crypto";

// eslint-disable-next-line @typescript-eslint/no-var-requires
const paypal = require("@paypal/checkout-server-sdk");

let cachedClient: any | null = null;

function getPaypalMode(): "sandbox" | "live" {
  const raw = process.env.PAYPAL_MODE?.trim().toLowerCase();
  if (raw === "live") return "live";
  return "sandbox";
}

function getServerClient() {
  if (cachedClient) return cachedClient;

  const clientId = process.env.PAYPAL_CLIENT_ID?.trim();
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("PayPal no configurado: faltan PAYPAL_CLIENT_ID / PAYPAL_CLIENT_SECRET");
  }

  const mode = getPaypalMode();
  const environment =
    mode === "live"
      ? new paypal.core.LiveEnvironment(clientId, clientSecret)
      : new paypal.core.SandboxEnvironment(clientId, clientSecret);

  cachedClient = new paypal.core.PayPalHttpClient(environment);
  return cachedClient;
}

export async function paypalCreateOrder(input: {
  amount: number;
  currency: string; // "usd" | "eur" (o lo que tu plan devuelva)
  description: string;
  customId: string;
  returnUrl: string;
  cancelUrl: string;
}): Promise<{ orderId: string; approveUrl: string }> {
  const value = input.amount.toFixed(2);
  const currencyCode = input.currency.toUpperCase();

  const request = new paypal.orders.OrdersCreateRequest();
  request.headers["prefer"] = "return=representation";

  request.requestBody({
    intent: "CAPTURE",
    application_context: {
      return_url: input.returnUrl,
      cancel_url: input.cancelUrl,
      brand_name: "Valky",
      landing_page: "BILLING",
      user_action: "CONTINUE",
      shipping_preference: "NO_SHIPPING",
      locale: "es-CO",
    },
    purchase_units: [
      {
        reference_id: `PU-${randomUUID()}`,
        description: input.description,
        custom_id: input.customId,
        amount: {
          currency_code: currencyCode,
          value,
        },
      },
    ],
  });

  const response = await getServerClient().execute(request);
  const approveUrl =
    response?.result?.links?.find((l: any) => l.rel === "approve")?.href ?? null;
  if (!approveUrl) {
    throw new Error("No se recibió el link de aprobación de PayPal");
  }

  return { orderId: response.result.id, approveUrl };
}

export async function paypalCaptureOrder(orderId: string): Promise<any> {
  const request = new paypal.orders.OrdersCaptureRequest(orderId);
  request.requestBody({});

  const response = await getServerClient().execute(request);
  return response?.result;
}

