import { Resend } from "resend";

type PurchaseEmailParams = {
  to: string;
  productName: string;
  planLabel: string;
  ticketId: string;
  discordUrl: string | null;
};

export async function sendPurchaseEmail(
  params: PurchaseEmailParams
): Promise<{ sent: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL ?? "Valky <onboarding@resend.dev>";

  if (!apiKey) {
    return { sent: false, error: "RESEND_API_KEY no configurada" };
  }

  const discordSteps = params.discordUrl
    ? `
      <ol style="color:#ece8e1;line-height:1.8;padding-left:20px;">
        <li>Entra a nuestro <a href="${params.discordUrl}" style="color:#ff4655;">Discord</a></li>
        <li>Abre un ticket en el canal de compras / soporte</li>
        <li>Pega tu <strong>ID de pedido</strong> (abajo)</li>
        <li>Te enviaremos el cheat y ayuda para instalarlo</li>
      </ol>
    `
    : `<p>Entra a nuestro Discord y abre un ticket con tu ID de pedido.</p>`;

  const resend = new Resend(apiKey);

  try {
    await resend.emails.send({
      from,
      to: params.to,
      subject: `Pago confirmado — ${params.productName} | Valky`,
      html: `
        <div style="font-family:sans-serif;background:#0f1923;color:#ece8e1;padding:24px;max-width:520px;">
          <h1 style="color:#ff4655;text-transform:uppercase;margin:0 0 16px;">Pago confirmado</h1>
          <p>Gracias por tu compra de <strong>${params.productName}</strong> (${params.planLabel}).</p>
          <h2 style="font-size:14px;color:#8b9bb4;text-transform:uppercase;margin:24px 0 8px;">Siguiente paso — Discord</h2>
          ${discordSteps}
          <div style="margin:24px 0;padding:16px;background:#000;border:1px solid #ff4655;text-align:center;">
            <p style="margin:0;font-size:11px;color:#8b9bb4;text-transform:uppercase;">Tu ID de pedido (cópialo en el ticket)</p>
            <p style="margin:12px 0 0;font-family:monospace;font-size:22px;color:#ff4655;letter-spacing:2px;">${params.ticketId}</p>
          </div>
          <p style="font-size:12px;color:#8b9bb4;">Sin este ID no podemos verificar tu pago. Valky no está afiliado a Riot Games.</p>
        </div>
      `,
    });
    return { sent: true };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Error al enviar email",
    };
  }
}
