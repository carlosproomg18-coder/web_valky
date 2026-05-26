"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { confirmCryptoPayment } from "@/app/actions";

export function ConfirmCryptoButton({ orderId }: { orderId: string }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleConfirm() {
    if (!confirm("¿Confirmas que recibiste el pago en cripto?")) return;

    startTransition(async () => {
      const res = await confirmCryptoPayment(orderId);
      if (!res.success) {
        alert(res.error ?? "No se pudo confirmar");
        return;
      }
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleConfirm}
      disabled={pending}
      className="valky-btn-primary text-xs px-3 py-1.5 disabled:opacity-50"
    >
      {pending ? "…" : "Confirmar pago"}
    </button>
  );
}
