import { NextResponse } from "next/server";
import { getOrderById } from "@/lib/orders";
import {
  getManualPaymentAssetById,
  getPaymentConfig,
  manualAmountFromPlan,
} from "@/lib/payments";

type Params = { params: Promise<{ orderId: string }> };

export async function GET(_request: Request, { params }: Params) {
  const { orderId } = await params;

  try {
    const order = await getOrderById(orderId);
    if (
      !order ||
      (order.paymentMethod !== "crypto" && order.paymentMethod !== "transfer")
    ) {
      return NextResponse.json({ error: "Pedido no encontrado" }, { status: 404 });
    }

    const asset = order.cryptoAsset ? getManualPaymentAssetById(order.cryptoAsset) : null;
    if (!asset) {
      return NextResponse.json({ error: "Configuración de pago inválida" }, { status: 500 });
    }

    const { amount, display, note } = manualAmountFromPlan(
      asset,
      order.amount,
      order.currency
    );
    const config = getPaymentConfig();
    const discordUrl = process.env.NEXT_PUBLIC_DISCORD_URL ?? null;

    return NextResponse.json({
      orderId: order.id,
      ticketId: order.ticketId,
      status: order.status,
      paymentMethod: order.paymentMethod,
      productName: order.productName,
      planLabel: order.planLabel,
      amount,
      amountDisplay: display,
      amountNote: note,
      asset: {
        label: asset.label,
        network: asset.network,
        symbol: asset.symbol,
        address: asset.address,
        instructions: asset.instructions,
        category: asset.category,
      },
      cryptoTxHash: order.cryptoTxHash,
      expiresInHours: config.orderExpiryHours,
      discordUrl,
    });
  } catch (err) {
    console.error("[pago]", err);
    return NextResponse.json({ error: "Error al cargar el pedido" }, { status: 500 });
  }
}
