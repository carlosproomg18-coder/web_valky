import { getPlanById } from "@/data/products";
import { getProductById } from "@/data/products-server";
import type { Order, PaymentMethod } from "@/lib/orders";
import { getOrderById, saveOrder, updateOrder } from "@/lib/orders";
import {
  getManualPaymentAssetById,
  getPaymentConfig,
} from "@/lib/payments";
import { generateUniqueTicketId } from "@/lib/ticket-id";

export async function createManualPendingOrder(input: {
  productId: string;
  planId: string;
  assetId: string;
}): Promise<{ orderId: string; ticketId: string } | { error: string }> {
  const config = getPaymentConfig();
  const asset = getManualPaymentAssetById(input.assetId);
  if (!asset) {
    return { error: "Método de pago no disponible" };
  }

  if (asset.category === "crypto" && !config.cryptoEnabled) {
    return { error: "Pagos en cripto no configurados" };
  }
  if (asset.category === "transfer" && !config.transferEnabled) {
    return { error: "Transferencias no configuradas" };
  }

  const product = await getProductById(input.productId);
  if (!product) return { error: "Producto no encontrado" };

  const plan = getPlanById(product, input.planId);
  if (!plan) return { error: "Plan no válido" };

  const paymentMethod: PaymentMethod =
    asset.category === "transfer" ? "transfer" : "crypto";

  const ticketId = await generateUniqueTicketId();

  const order = await saveOrder({
    stripeSessionId: `manual_pending_${crypto.randomUUID()}`,
    productId: product.id,
    productName: product.name,
    planId: plan.id,
    planLabel: plan.label,
    planDays: plan.days && plan.days > 0 ? plan.days : null,
    amount: plan.price,
    currency: plan.currency,
    customerEmail: null,
    ticketId,
    status: "pending",
    paymentMethod,
    cryptoAsset: asset.id,
    cryptoTxHash: null,
    paidAt: null,
  });

  return { orderId: order.id, ticketId: order.ticketId };
}

export async function confirmManualOrderByAdmin(orderId: string): Promise<Order | null> {
  const order = await getOrderById(orderId);
  if (!order) return null;
  if (order.paymentMethod !== "crypto" && order.paymentMethod !== "transfer") {
    return null;
  }
  if (order.status === "paid") return order;

  return updateOrder(orderId, {
    status: "paid",
    paidAt: new Date().toISOString(),
  });
}

/** @deprecated */
export const createCryptoPendingOrder = createManualPendingOrder;
/** @deprecated */
export const confirmCryptoOrderByAdmin = confirmManualOrderByAdmin;
