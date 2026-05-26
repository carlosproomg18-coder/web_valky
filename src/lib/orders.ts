import fs from "fs/promises";
import path from "path";
import { getSupabaseAdmin } from "@/lib/supabase";

export type OrderStatus = "pending" | "paid" | "cancelled";
export type PaymentMethod = "paypal" | "crypto" | "transfer";

export type Order = {
  id: string;
  stripeSessionId: string;
  productId: string;
  productName: string;
  planId: string;
  planLabel: string;
  planDays: number | null;
  amount: number;
  currency: string;
  customerEmail: string | null;
  /** ID único que el cliente pega en Discord (ticket de soporte). */
  ticketId: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  cryptoAsset: string | null;
  cryptoTxHash: string | null;
  paidAt: string | null;
  createdAt: string;
};

export type CreateOrderInput = Omit<Order, "id" | "createdAt">;

const ordersFile = path.join(process.cwd(), "src/data/orders.json");

async function readLocalOrders(): Promise<Order[]> {
  try {
    const raw = await fs.readFile(ordersFile, "utf-8");
    const parsed = JSON.parse(raw) as Array<Record<string, unknown>>;
    return parsed.map(normalizeLegacyOrder);
  } catch {
    return [];
  }
}

function normalizeLegacyOrder(row: Record<string, unknown>): Order {
  const ticketId = String(row.ticketId ?? row.licenseKey ?? "");
  const status = (row.status as OrderStatus) ?? "paid";
  const paymentMethod = (row.paymentMethod as PaymentMethod) ?? "paypal";
  return {
    id: String(row.id),
    stripeSessionId: String(row.stripeSessionId),
    productId: String(row.productId),
    productName: String(row.productName),
    planId: String(row.planId),
    planLabel: String(row.planLabel),
    planDays: row.planDays != null ? Number(row.planDays) : null,
    amount: Number(row.amount),
    currency: String(row.currency),
    customerEmail: row.customerEmail ? String(row.customerEmail) : null,
    ticketId,
    status,
    paymentMethod,
    cryptoAsset: row.cryptoAsset ? String(row.cryptoAsset) : null,
    cryptoTxHash: row.cryptoTxHash ? String(row.cryptoTxHash) : null,
    paidAt: row.paidAt ? String(row.paidAt) : status === "paid" ? String(row.createdAt) : null,
    createdAt: String(row.createdAt),
  };
}

async function writeLocalOrders(orders: Order[]): Promise<void> {
  await fs.mkdir(path.dirname(ordersFile), { recursive: true });
  await fs.writeFile(ordersFile, JSON.stringify(orders, null, 2), "utf-8");
}

function orderToSupabaseRow(order: Order) {
  return {
    payment_session_id: order.stripeSessionId,
    product_id: order.productId,
    product_name: order.productName,
    plan_id: order.planId,
    plan_label: order.planLabel,
    plan_days: order.planDays,
    amount: order.amount,
    currency: order.currency,
    customer_email: order.customerEmail,
    license_key: order.ticketId,
    status: order.status,
    payment_method: order.paymentMethod,
    crypto_asset: order.cryptoAsset,
    crypto_tx_hash: order.cryptoTxHash,
    paid_at: order.paidAt,
  };
}

export async function saveOrder(input: CreateOrderInput): Promise<Order> {
  const order: Order = {
    ...input,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  };

  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { error } = await supabase.from("orders").insert(orderToSupabaseRow(order));
    if (error) throw error;
    return order;
  }

  const list = await readLocalOrders();
  if (!list.some((o) => o.stripeSessionId === order.stripeSessionId)) {
    list.unshift(order);
    await writeLocalOrders(list);
  }
  return order;
}

export async function getOrders(limit = 100): Promise<Order[]> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);
    if (error) throw error;
    return (data ?? []).map((row) => mapRowToOrder(row as Record<string, unknown>));
  }

  const list = await readLocalOrders();
  return list.slice(0, limit);
}

export async function getOrderById(id: string): Promise<Order | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("id", id)
      .maybeSingle();
    if (error) throw error;
    return data ? mapRowToOrder(data as Record<string, unknown>) : null;
  }

  const list = await readLocalOrders();
  return list.find((o) => o.id === id) ?? null;
}

export async function getOrderByTicketId(ticketId: string): Promise<Order | null> {
  const normalized = ticketId.trim().toUpperCase();
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("license_key", normalized)
      .maybeSingle();
    if (error) throw error;
    return data ? mapRowToOrder(data as Record<string, unknown>) : null;
  }

  const list = await readLocalOrders();
  return list.find((o) => o.ticketId.toUpperCase() === normalized) ?? null;
}

export async function getOrderBySessionId(
  sessionId: string
): Promise<Order | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const { data, error } = await supabase
      .from("orders")
      .select("*")
      .eq("payment_session_id", sessionId)
      .maybeSingle();
    if (error) throw error;
    return data ? mapRowToOrder(data as Record<string, unknown>) : null;
  }

  const list = await readLocalOrders();
  return list.find((o) => o.stripeSessionId === sessionId) ?? null;
}

export async function updateOrder(
  id: string,
  patch: Partial<
    Pick<Order, "status" | "cryptoTxHash" | "paidAt" | "customerEmail">
  >
): Promise<Order | null> {
  const supabase = getSupabaseAdmin();
  if (supabase) {
    const dbPatch: Record<string, unknown> = {};
    if (patch.status) dbPatch.status = patch.status;
    if (patch.cryptoTxHash !== undefined) dbPatch.crypto_tx_hash = patch.cryptoTxHash;
    if (patch.paidAt !== undefined) dbPatch.paid_at = patch.paidAt;
    if (patch.customerEmail !== undefined) dbPatch.customer_email = patch.customerEmail;

    const { data, error } = await supabase
      .from("orders")
      .update(dbPatch)
      .eq("id", id)
      .select("*")
      .maybeSingle();
    if (error) throw error;
    return data ? mapRowToOrder(data as Record<string, unknown>) : null;
  }

  const list = await readLocalOrders();
  const index = list.findIndex((o) => o.id === id);
  if (index === -1) return null;

  list[index] = { ...list[index], ...patch };
  await writeLocalOrders(list);
  return list[index];
}

function mapRowToOrder(row: Record<string, unknown>): Order {
  const status = (row.status as OrderStatus) ?? "paid";
  const paymentMethod = (row.payment_method as PaymentMethod) ?? "paypal";
  const createdAt = String(row.created_at);
  const paidAtRaw = row.paid_at;

  return {
    id: String(row.id),
    stripeSessionId: String(row.payment_session_id),
    productId: String(row.product_id),
    productName: String(row.product_name),
    planId: String(row.plan_id),
    planLabel: String(row.plan_label),
    planDays: row.plan_days != null ? Number(row.plan_days) : null,
    amount: Number(row.amount),
    currency: String(row.currency),
    customerEmail: row.customer_email ? String(row.customer_email) : null,
    ticketId: String(row.license_key ?? row.ticket_id ?? ""),
    status,
    paymentMethod,
    cryptoAsset: row.crypto_asset ? String(row.crypto_asset) : null,
    cryptoTxHash: row.crypto_tx_hash ? String(row.crypto_tx_hash) : null,
    paidAt: paidAtRaw
      ? String(paidAtRaw)
      : status === "paid"
        ? createdAt
        : null,
    createdAt,
  };
}
