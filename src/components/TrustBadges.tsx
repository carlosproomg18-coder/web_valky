const badges = [
  {
    title: "Pagos Seguros",
    desc: "PayPal Checkout cifrado. Tus datos de tarjeta nunca tocan nuestros servidores.",
  },
  {
    title: "HTTPS + CSP",
    desc: "Cabeceras de seguridad estrictas en cada respuesta del sitio.",
  },
  {
    title: "Licencia instantánea",
    desc: "Tras el pago recibes tu clave de activación al momento.",
  },
  {
    title: "Soporte Discord",
    desc: "Ayuda humana para instalación y dudas técnicas.",
  },
];

export function TrustBadges() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {badges.map((b) => (
        <div
          key={b.title}
          className="border border-[var(--valky-border)] bg-valky-panel/50 p-4"
          style={{
            clipPath:
              "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))",
          }}
        >
          <h4 className="text-sm font-bold uppercase tracking-wider text-valky-white">
            {b.title}
          </h4>
          <p className="mt-2 text-xs leading-relaxed text-valky-muted">{b.desc}</p>
        </div>
      ))}
    </div>
  );
}
