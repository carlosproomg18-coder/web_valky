import { NextResponse } from "next/server";
import {
  getOrderBySessionId,
  saveOrder,
  type Order,
} from "@/lib/orders";
import { getPlanById } from "@/data/products";
import { getProductById } from "@/data/products-server";
import { paypalCaptureOrder } from "@/lib/paypal";
import { generateUniqueTicketId } from "@/lib/ticket-id";
import { sendPurchaseEmail } from "@/lib/email";
import { rateLimit } from "@/lib/rate-limit";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const sessionId = searchParams.get("session_id");

  if (!sessionId) {
    return NextResponse.json({ error: "Sesión inválida" }, { status: 400 });
  }

  // Rate-limit suave para evitar abusos en el endpoint de confirmación.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "api";
  const rl = rateLimit(`order:${ip}`, 20, 60_000);
  if (!rl.ok) {
    return NextResponse.json({ error: "Demasiadas consultas" }, { status: 429 });
  }

  try {
    let order = await getOrderBySessionId(sessionId);

    if (!order) {
      const captureResult = await paypalCaptureOrder(sessionId);
      const customId =
        captureResult?.purchase_units?.[0]?.custom_id ?? "";
      let parsed: { productId: string; planId: string } | null = null;
      try {
        const decoded = Buffer.from(customId, "base64").toString("utf8");
        parsed = JSON.parse(decoded);
      } catch {
        parsed = null;
      }

      if (!parsed?.productId || !parsed?.planId) {
        return NextResponse.json(
          { error: "No se pudo interpretar la orden de PayPal" },
          { status: 400 }
        );
      }

      const product = await getProductById(parsed.productId);
      if (!product) {
        return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
      }

      const plan = getPlanById(product, parsed.planId);
      if (!plan) {
        return NextResponse.json({ error: "Plan inválido" }, { status: 400 });
      }

      const ticketId = await generateUniqueTicketId();
      const email =
        captureResult?.payer?.email_address ??
        captureResult?.payer?.payer_id ??
        null;

      order = await saveOrder({
        stripeSessionId: sessionId,
        productId: product.id,
        productName: product.name,
        planId: plan.id,
        planLabel: plan.label,
        planDays: plan.days && plan.days > 0 ? plan.days : null,
        amount: plan.price,
        currency: plan.currency,
        customerEmail: typeof email === "string" ? email : null,
        ticketId,
        status: "paid",
        paymentMethod: "paypal",
        cryptoAsset: null,
        cryptoTxHash: null,
        paidAt: new Date().toISOString(),
      });

      if (order.customerEmail) {
        await sendPurchaseEmail({
          to: order.customerEmail,
          productName: product.name,
          planLabel: plan.label,
          ticketId: order.ticketId,
          discordUrl: process.env.NEXT_PUBLIC_DISCORD_URL ?? null,
        });
      }
    }

    if (!order) {
      return NextResponse.json({ error: "No se pudo registrar el pedido" }, { status: 500 });
    }

    return NextResponse.json({
      productName: order.productName,
      planLabel: order.planLabel,
      ticketId: order.ticketId,
      customerEmail: order.customerEmail,
      emailed: Boolean(order.customerEmail && process.env.RESEND_API_KEY),
    });
  } catch (err) {
    console.error("[order]", err);
    return NextResponse.json({ error: "No se pudo verificar el pedido" }, { status: 500 });
  }
}
