import Link from "next/link";
import { getDiscordUrl } from "@/lib/site";
import { SuccessContent } from "./SuccessContent";

type Props = {
  searchParams: Promise<{ session_id?: string; token?: string }>;
};

export const metadata = { title: "Compra exitosa" };

export default async function ExitoPage({ searchParams }: Props) {
  const { session_id, token } = await searchParams;
  const resolvedSessionId = session_id ?? token;

  return (
    <div className="mx-auto max-w-lg px-4 py-20 sm:px-6 text-center">
      <div className="valky-card p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-valky-red">
          Pago confirmado
        </p>
        <h1 className="mt-4 text-2xl font-bold uppercase text-valky-white">¡Pago confirmado!</h1>
        <p className="mt-2 text-sm text-valky-muted">
          Sigue los pasos para recibir tu cheat en Discord
        </p>
        <SuccessContent sessionId={resolvedSessionId} discordUrl={getDiscordUrl()} />
        <Link href="/tienda" className="valky-btn-ghost mt-8 inline-flex">
          Seguir comprando
        </Link>
      </div>
    </div>
  );
}
