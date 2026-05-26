import { CryptoPaymentPage } from "./CryptoPaymentPage";

export const dynamic = "force-dynamic";

export const metadata = { title: "Pago en cripto" };

type Props = { params: Promise<{ orderId: string }> };

export default async function PagoPage({ params }: Props) {
  const { orderId } = await params;

  return (
    <div className="mx-auto max-w-lg px-4 py-20 sm:px-6">
      <div className="valky-card p-8 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-valky-red">
          Pago privado
        </p>
        <h1 className="mt-4 text-2xl font-bold uppercase text-valky-white">
          Instrucciones de pago
        </h1>
        <p className="mt-2 text-sm text-valky-muted">
          Crypto · Binance · Nu — confirma el envío abajo
        </p>
        <CryptoPaymentPage orderId={orderId} />
      </div>
    </div>
  );
}
