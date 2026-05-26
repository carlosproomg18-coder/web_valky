import type { AcceptedMethod } from "@/lib/payments";

const CARD_STYLES: Record<string, string> = {
  visa: "bg-[#1A1F71] text-white",
  mastercard: "bg-[#EB001B] text-white",
  amex: "bg-[#006FCF] text-white",
};

export function PaymentMethodsBadges({ methods }: { methods: AcceptedMethod[] }) {
  if (methods.length === 0) return null;

  const cards = methods.filter((m) => m.category === "card");
  const cryptos = methods.filter((m) => m.category === "crypto");
  const transfers = methods.filter((m) => m.category === "transfer");

  return (
    <div className="space-y-4 text-left">
      {cards.length > 0 && (
        <MethodGroup title="Tarjeta">
          {cards.map((m) => (
            <Badge key={m.id} label={m.label} className={CARD_STYLES[m.id] ?? "bg-valky-panel text-valky-white"} />
          ))}
        </MethodGroup>
      )}
      {cryptos.length > 0 && (
        <MethodGroup title="Crypto">
          {cryptos.map((m) => (
            <Badge key={m.id} label={m.label} className="bg-valky-panel text-valky-white border border-[var(--valky-border)]" />
          ))}
        </MethodGroup>
      )}
      {transfers.length > 0 && (
        <MethodGroup title="Transferencia">
          {transfers.map((m) => (
            <Badge key={m.id} label={m.label} className="bg-amber-500/15 text-amber-200 border border-amber-500/30" />
          ))}
        </MethodGroup>
      )}
    </div>
  );
}

function MethodGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-valky-muted mb-2">
        {title}
      </p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function Badge({ label, className }: { label: string; className: string }) {
  return (
    <span
      className={`inline-flex items-center rounded px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide ${className}`}
    >
      {label}
    </span>
  );
}
