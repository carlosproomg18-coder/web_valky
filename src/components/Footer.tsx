import Image from "next/image";
import Link from "next/link";
import { getDiscordUrl } from "@/lib/site";

export function Footer() {
  const discord = getDiscordUrl();

  return (
    <footer className="mt-auto border-t border-[var(--valky-border)] bg-valky-gunmetal">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-3">
            <Image src="/logo.svg" alt="Valky" width={32} height={32} className="h-8 w-8" />
            <div>
              <p className="font-bold uppercase tracking-widest text-valky-white">Valky</p>
              <p className="text-sm text-valky-muted">Cheats premium para Valorant</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 text-sm text-valky-muted">
            <Link href="/tienda" className="hover:text-valky-red transition-colors">
              Tienda
            </Link>
            {discord && (
              <a
                href={discord}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-valky-red transition-colors"
              >
                Discord
              </a>
            )}
            <Link href="/terminos" className="hover:text-valky-red transition-colors">
              Términos
            </Link>
            <Link href="/privacidad" className="hover:text-valky-red transition-colors">
              Privacidad
            </Link>
          </div>
        </div>

        <p className="mt-8 border-t border-[var(--valky-border)] pt-8 text-center text-xs text-valky-muted">
          © {new Date().getFullYear()} Valky. Pagos procesados de forma segura por PayPal.
          Valky no está afiliado a Riot Games. El uso de cheats puede resultar en sanciones de
          cuenta.
        </p>
      </div>
    </footer>
  );
}
