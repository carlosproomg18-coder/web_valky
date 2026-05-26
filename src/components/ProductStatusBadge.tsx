import { STATUS_LABELS, type ProductStatus } from "@/data/products";

const styles: Record<ProductStatus, string> = {
  online: "bg-emerald-500/20 text-emerald-400 border-emerald-500/40",
  updating: "bg-amber-500/20 text-amber-400 border-amber-500/40",
  detected: "bg-valky-red/20 text-valky-red border-valky-red/40",
};

export function ProductStatusBadge({ status = "online" }: { status?: ProductStatus }) {
  return (
    <span
      className={`inline-block border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${styles[status]}`}
    >
      {STATUS_LABELS[status]}
    </span>
  );
}
