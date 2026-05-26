import type { Order } from "@/lib/orders";
import { getOrderByTicketId } from "@/lib/orders";

export function normalizeTicketIdInput(input: string): string {
  return input.trim().toUpperCase();
}

export function isValidTicketIdFormat(id: string): boolean {
  return /^VLKY-[A-F0-9]{4}-[A-F0-9]{4}$/.test(id);
}

function computeExpiry(order: Order): {
  expiresAt: string | null;
  daysRemaining: number | null;
  isExpired: boolean;
} {
  if (order.status !== "paid") {
    return { expiresAt: null, daysRemaining: null, isExpired: false };
  }

  if (!order.planDays || order.planDays <= 0) {
    return { expiresAt: null, daysRemaining: null, isExpired: false };
  }

  const start = order.paidAt ?? order.createdAt;
  const end = new Date(start).getTime() + order.planDays * 24 * 60 * 60 * 1000;
  const expiresAt = new Date(end).toISOString();
  const daysRemaining = Math.max(0, Math.ceil((end - Date.now()) / (24 * 60 * 60 * 1000)));
  const isExpired = Date.now() > end;

  return { expiresAt, daysRemaining, isExpired };
}

export type StaffTicketLookup =
  | { found: false; error: string }
  | {
      found: true;
      ticketId: string;
      orderId: string;
      customerEmail: string | null;
      productId: string;
      productName: string;
      planId: string;
      planLabel: string;
      planDays: number | null;
      amount: number;
      currency: string;
      purchasedAt: string;
      expiresAt: string | null;
      daysRemaining: number | null;
      isExpired: boolean;
      stripeSessionId: string;
      status: Order["status"];
      paymentMethod: Order["paymentMethod"];
      cryptoAsset: string | null;
      cryptoTxHash: string | null;
    };

/** Búsqueda completa para staff (incluye pedidos expirados). */
export async function staffLookupTicket(rawId: string): Promise<StaffTicketLookup> {
  const ticketId = normalizeTicketIdInput(rawId);

  if (!ticketId) {
    return { found: false, error: "Introduce un ID de pedido" };
  }

  if (!isValidTicketIdFormat(ticketId)) {
    return {
      found: false,
      error: "Formato inválido. Debe ser tipo VLKY-XXXX-XXXX",
    };
  }

  const order = await getOrderByTicketId(ticketId);
  if (!order) {
    return {
      found: false,
      error: "No hay ningún pedido con ese ID. Comprueba el pago o que el cliente lo copió bien.",
    };
  }

  const { expiresAt, daysRemaining, isExpired } = computeExpiry(order);

  return {
    found: true,
    ticketId: order.ticketId,
    orderId: order.id,
    customerEmail: order.customerEmail,
    productId: order.productId,
    productName: order.productName,
    planId: order.planId,
    planLabel: order.planLabel,
    planDays: order.planDays,
    amount: order.amount,
    currency: order.currency,
    purchasedAt: order.createdAt,
    expiresAt,
    daysRemaining,
    isExpired,
    stripeSessionId: order.stripeSessionId,
    status: order.status,
    paymentMethod: order.paymentMethod,
    cryptoAsset: order.cryptoAsset,
    cryptoTxHash: order.cryptoTxHash,
  };
}
