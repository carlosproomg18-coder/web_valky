import Image from "next/image";

type Props = {
  src?: string;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
  fill?: boolean;
};

export function ProductImage({
  src,
  alt,
  className = "",
  priority = false,
  sizes,
  fill = false,
}: Props) {
  if (!src) {
    return (
      <div
        className={`flex items-center justify-center bg-valky-panel/80 border border-[var(--valky-border)] ${className}`}
        style={{
          clipPath:
            "polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))",
        }}
      >
        <div className="text-center p-6">
          <span className="text-4xl font-bold text-valky-red/40">V</span>
          <p className="mt-2 text-xs uppercase tracking-widest text-valky-muted">Sin imagen</p>
        </div>
      </div>
    );
  }

  const isLocal = src.startsWith("/");

  if (fill) {
    return (
      <Image
        src={src}
        alt={alt}
        fill
        className={`object-cover ${className}`}
        priority={priority}
        sizes={sizes ?? "(max-width: 768px) 100vw, 50vw"}
        unoptimized={!isLocal}
      />
    );
  }

  return (
    <div
      className={`relative overflow-hidden border border-[var(--valky-border)] ${className}`}
      style={{
        clipPath:
          "polygon(0 0, calc(100% - 12px) 0, 100% 12px, 100% 100%, 12px 100%, 0 calc(100% - 12px))",
      }}
    >
      <Image
        src={src}
        alt={alt}
        width={800}
        height={500}
        className="h-full w-full object-cover"
        priority={priority}
        sizes={sizes ?? "(max-width: 768px) 100vw, 400px"}
        unoptimized={!isLocal}
      />
    </div>
  );
}
