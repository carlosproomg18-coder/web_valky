export const metadata = { title: "Términos de uso" };

export default function TerminosPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6 prose prose-invert">
      <h1 className="text-2xl font-bold uppercase tracking-widest text-valky-white">
        Términos de uso
      </h1>
      <div className="mt-8 space-y-4 text-sm text-valky-muted leading-relaxed">
        <p>
          Al comprar en Valky obtienes una licencia personal, no transferible, para usar el
          software descrito en cada producto. No está permitida la redistribución ni la reventa
          de licencias.
        </p>
        <p>
          Los cheats son herramientas de terceros no autorizadas por Riot Games. El usuario asume
          el riesgo de sanciones, incluido baneo permanente de cuenta. Valky no se responsabiliza
          por pérdidas derivadas del uso del software.
        </p>
        <p>
          Debes cumplir los términos de servicio de Riot Games y las leyes de tu país. No está
          permitida la redistribución, reventa ni compartir licencias.
        </p>
        <p>
          Ofrecemos soporte razonable para instalación vía Discord. Los reembolsos se evalúan caso
          por caso dentro de las primeras 48 horas si el producto no funciona y el soporte no puede
          resolverlo.
        </p>
      </div>
    </div>
  );
}
