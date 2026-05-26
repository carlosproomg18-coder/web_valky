import { getOrderByTicketId } from "@/lib/orders";
import { isValidTicketIdFormat, normalizeTicketIdInput } from "@/lib/ticket-lookup";

export type TicketVerifyResult =
  | {
      valid: true;
      productName: string;
      planLabel: string;
      expiresAt: string | null;
      daysRemaining: number | null;
      customerEmail: string | null;
    }
  | { valid: false; reason: string };

/** Solo válido si el ID existe en tus pedidos (no se puede inventar). */
export async function verifyTicketId(ticketId: string): Promise<TicketVerifyResult> {
  const normalized = normalizeTicketIdInput(ticketId);
  if (!isValidTicketIdFormat(normalized)) {
    return { valid: false, reason: "Formato de ID inválido" };
  }

  const order = await getOrderByTicketId(normalized);
  if (!order) {
    return { valid: false, reason: "ID no encontrado. Comprueba el pago o contacta soporte." };
  }

  if (order.status === "pending") {
    return {
      valid: false,
      reason: "Pago en cripto pendiente de confirmación por el staff.",
    };
  }

  if (order.status !== "paid") {
    return { valid: false, reason: "Este pedido no está activo." };
  }

  let expiresAt: string | null = null;
  let daysRemaining: number | null = null;

  if (order.planDays && order.planDays > 0) {
    const start = order.paidAt ?? order.createdAt;
    const end = new Date(start).getTime() + order.planDays * 24 * 60 * 60 * 1000;
    expiresAt = new Date(end).toISOString();
    daysRemaining = Math.max(0, Math.ceil((end - Date.now()) / (24 * 60 * 60 * 1000)));
    if (Date.now() > end) {
      return { valid: false, reason: "Este pedido ya expiró" };
    }
  }

  return {
    valid: true,
    productName: order.productName,
    planLabel: order.planLabel,
    expiresAt,
    daysRemaining,
    customerEmail: order.customerEmail,
  };
}
