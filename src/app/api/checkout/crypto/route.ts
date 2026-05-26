import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createManualPendingOrder } from "@/lib/manual-checkout";
import { rateLimit } from "@/lib/rate-limit";

const bodySchema = z.object({
  productId: z.string().min(1),
  planId: z.string().min(1),
  cryptoAssetId: z.string().min(1).optional(),
  assetId: z.string().min(1).optional(),
});

export async function POST(request: Request) {
  try {
    const hdrs = await headers();
    const ip =
      hdrs.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

    const { ok } = rateLimit(`manual_checkout:${ip}`, 10, 60_000);
    if (!ok) {
      return NextResponse.json({ error: "Demasiados intentos" }, { status: 429 });
    }

    const json = await request.json();
    const parsed = bodySchema.safeParse(json);
    const assetId = parsed.success
      ? (parsed.data.assetId ?? parsed.data.cryptoAssetId)
      : undefined;

    if (!assetId) {
      return NextResponse.json({ error: "assetId requerido" }, { status: 400 });
    }

    const result = await createManualPendingOrder({
      productId: json.productId,
      planId: json.planId,
      assetId,
    });

    if ("error" in result) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
    return NextResponse.json({
      orderId: result.orderId,
      ticketId: result.ticketId,
      url: `${siteUrl}/pago/${result.orderId}`,
    });
  } catch (err) {
    console.error("[checkout/crypto]", err);
    return NextResponse.json({ error: "Error al crear el pedido" }, { status: 500 });
  }
}
