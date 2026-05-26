import Image from "next/image";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import { TrustBadges } from "@/components/TrustBadges";
import { getProducts } from "@/data/products-server";

export const dynamic = "force-dynamic";

const faqs = [
  {
    q: "¿Es seguro pagar aquí?",
    a: "Sí. Usamos PayPal Checkout: el pago ocurre en servidores seguros. Nosotros no almacenamos datos de tarjeta.",
  },
  {
    q: "¿Cuándo recibo mi cheat?",
    a: "Tras pagar (cripto o tarjeta si está activa) recibes un ID único (VLKY-…). Con cripto, el staff confirma tu envío y luego abres ticket en Discord con ese ID.",
  },
  {
    q: "¿Qué métodos de pago aceptáis?",
    a: "Tarjetas Visa/Mastercard, Apple Pay, Google Pay y Link, según disponibilidad en tu país.",
  },
  {
    q: "¿Hay reembolsos?",
    a: "Ofrecemos reembolso en 48 h si el cheat no funciona en tu PC y nuestro soporte no puede resolverlo.",
  },
];

export default async function HomePage() {
  const products = await getProducts();
  return (
    <>
      <section className="relative overflow-hidden valky-grid-bg">
        <div className="absolute inset-0 bg-gradient-to-b from-valky-gunmetal/40 via-transparent to-valky-black pointer-events-none" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-96 w-96 rounded-full bg-valky-red/10 blur-[120px] pointer-events-none" />

        <div className="relative mx-auto max-w-6xl px-4 py-24 sm:px-6 sm:py-32">
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-8 group">
              <div className="absolute inset-0 rounded-full bg-valky-red/20 blur-xl opacity-80 group-hover:bg-valky-red/35 group-hover:blur-2xl transition-all duration-500 scale-95" />
              <Image
                src="/logo.svg"
                alt="Logo Valky"
                width={120}
                height={120}
                className="relative h-28 w-28 sm:h-32 sm:w-32 object-contain filter drop-shadow-[0_0_12px_rgba(255,70,85,0.4)]"
                priority
              />
            </div>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-valky-red">
              Tienda oficial
            </p>
            <h1 className="mt-4 max-w-3xl text-4xl font-bold uppercase leading-tight tracking-wide text-valky-white sm:text-6xl">
              Cheats para Valorant
              <span className="block text-valky-red">nivel pro</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-valky-muted">
              Cheats premium, instalación guiada y pagos blindados. Diseñado para jugadores que
              exigen ventaja competitiva.
            </p>
            <div className="mt-10 flex flex-wrap justify-center gap-4">
              <Link href="/tienda" className="valky-btn-primary">
                Ver tienda
              </Link>
              <Link href="#seguridad" className="valky-btn-ghost">
                Seguridad
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="cheats" className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="mb-12 flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-2xl font-bold uppercase tracking-widest text-valky-white">
              Catálogo
            </h2>
            <p className="mt-1 text-valky-muted">Elige tu cheat o el bundle completo</p>
          </div>
          <Link href="/tienda" className="text-sm font-semibold uppercase tracking-wider text-valky-red hover:underline">
            Ver todos →
          </Link>
        </div>
        <div className="grid gap-6 sm:grid-cols-2">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>

      <section id="seguridad" className="border-y border-[var(--valky-border)] bg-valky-gunmetal/50 py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <h2 className="text-center text-2xl font-bold uppercase tracking-widest text-valky-white">
            Seguridad primero
          </h2>
          <p className="mx-auto mt-3 max-w-lg text-center text-valky-muted">
            Tu dinero y tus datos están protegidos con las mismas prácticas que usan las grandes
            tiendas online.
          </p>
          <div className="mt-12">
            <TrustBadges />
          </div>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl px-4 py-20 sm:px-6">
        <h2 className="text-center text-2xl font-bold uppercase tracking-widest text-valky-white">
          FAQ
        </h2>
        <dl className="mt-10 space-y-6">
          {faqs.map((item) => (
            <div
              key={item.q}
              className="border border-[var(--valky-border)] bg-valky-panel/30 p-5"
            >
              <dt className="font-bold uppercase tracking-wide text-valky-white">{item.q}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-valky-muted">{item.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
