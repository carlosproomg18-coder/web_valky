import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getOrderById, updateOrder } from "@/lib/orders";
import { rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  orderId: z.string().uuid(),
  txHash: z.string().max(200).optional(),
});

export async function POST(request: Request) {
  try {
    const hdrs = await headers();
    const ip =
      hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

    const { ok } = rateLimit(`crypto_submit:${ip}`, 20, 60_000);
    if (!ok) {
      return NextResponse.json({ error: "Demasiados intentos" }, { status: 429 });
    }

    const json = await request.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
    }

    const order = await getOrderById(parsed.data.orderId);
    if (
      !order ||
      (order.paymentMethod !== "crypto" && order.paymentMethod !== "transfer")
    ) {
      return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
    }

    if (order.status === "paid") {
      return NextResponse.json({ ok: true, status: "paid" });
    }

    const txHash = parsed.data.txHash?.trim() || null;
    await updateOrder(order.id, { cryptoTxHash: txHash });

    return NextResponse.json({ ok: true, status: "pending" });
  } catch (err) {
    console.error("[crypto/submit]", err);
    return NextResponse.json({ error: "Error al registrar" }, { status: 500 });
  }
}
