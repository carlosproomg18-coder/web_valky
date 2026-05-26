export const metadata = { title: "Privacidad" };

export default function PrivacidadPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <h1 className="text-2xl font-bold uppercase tracking-widest text-valky-white">
        Política de privacidad
      </h1>
      <div className="mt-8 space-y-4 text-sm text-valky-muted leading-relaxed">
        <p>
          Recopilamos únicamente el email y datos de facturación que PayPal procesa en tu nombre.
          No almacenamos números de tarjeta en nuestros servidores.
        </p>
        <p>
          Usamos cookies técnicas mínimas para el funcionamiento del sitio. No vendemos datos a
          terceros.
        </p>
        <p>
          Para ejercer derechos ARCO/GDPR, contacta a través del Discord de soporte indicado tras
          la compra.
        </p>
      </div>
    </div>
  );
}
