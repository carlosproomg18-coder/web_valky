import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getPlanById } from "@/data/products";
import { getProductById } from "@/data/products-server";
import { rateLimit } from "@/lib/rate-limit";
import { getPaymentConfig } from "@/lib/payments";
import { paypalCreateOrder } from "@/lib/paypal";

const bodySchema = z.object({
  productId: z.string().min(1),
  planId: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const hdrs = await headers();
    const ip =
      hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ??
      hdrs.get("x-real-ip") ??
      "unknown";

    const { ok } = rateLimit(`checkout:${ip}`, 15, 60_000);
    if (!ok) {
      return NextResponse.json(
        { error: "Demasiados intentos. Espera un minuto." },
        { status: 429 }
      );
    }

    const json = await request.json();
    const parsed = bodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json({ error: "Datos inválidos" }, { status: 400 });
    }

    if (!getPaymentConfig().cardEnabled) {
      return NextResponse.json(
        { error: "Pagos con tarjeta no disponibles. Elige crypto o transferencia." },
        { status: 400 }
      );
    }

    const product = await getProductById(parsed.data.productId);
    if (!product) {
      return NextResponse.json({ error: "Producto no encontrado" }, { status: 404 });
    }

    const plan = getPlanById(product, parsed.data.planId);
    if (!plan) {
      return NextResponse.json({ error: "Plan de duración no válido" }, { status: 400 });
    }

    const siteUrl =
      process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    const lineName =
      plan.id === "default" ? product.name : `${product.name} — ${plan.label}`;

    const customPayload = {
      productId: product.id,
      planId: plan.id,
    };
    const customId = Buffer.from(
      JSON.stringify(customPayload),
      "utf8"
    ).toString("base64");

    const { approveUrl } = await paypalCreateOrder({
      amount: plan.price,
      currency: plan.currency,
      description: lineName,
      customId,
      returnUrl: `${siteUrl}/exito?provider=paypal`,
      cancelUrl: `${siteUrl}/cancelado?provider=paypal`,
    });

    return NextResponse.json({ url: approveUrl });
  } catch (err) {
    console.error("[checkout]", err);
    const message =
      err instanceof Error && err.message.includes("PayPal")
        ? "Pagos no configurados. Contacta al administrador."
        : "Error al crear la sesión de pago";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
