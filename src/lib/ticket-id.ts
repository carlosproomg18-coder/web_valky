import { randomBytes } from "crypto";
import { getOrderByTicketId } from "@/lib/orders";

/** ID único aleatorio por compra (no se puede adivinar). */
function randomTicketId(): string {
  const hex = randomBytes(4).toString("hex").toUpperCase();
  return `VLKY-${hex.slice(0, 4)}-${hex.slice(4, 8)}`;
}

export async function generateUniqueTicketId(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const id = randomTicketId();
    const existing = await getOrderByTicketId(id);
    if (!existing) return id;
  }
  throw new Error("No se pudo generar un ID de pedido único");
}
