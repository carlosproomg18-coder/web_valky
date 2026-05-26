"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

const nav = [
  { href: "/#cheats", label: "Cheats" },
  { href: "/tienda", label: "Tienda" },
  { href: "/#seguridad", label: "Seguridad" },
  { href: "/#faq", label: "FAQ" },
];

export function Header() {
  const [open, setOpen] = useState(false);
  const discord = process.env.NEXT_PUBLIC_DISCORD_URL;

  return (
    <header className="sticky top-0 z-50 border-b border-[var(--valky-border)] bg-valky-black/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-3 group" onClick={() => setOpen(false)}>
          <Image
            src="/logo.svg"
            alt="Valky"
            width={36}
            height={36}
            className="h-9 w-9 object-contain"
            priority
          />
          <span className="text-lg font-bold uppercase tracking-[0.2em] text-valky-white group-hover:text-valky-red transition-colors">
            Valky
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-8">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium uppercase tracking-wider text-valky-muted hover:text-valky-white transition-colors"
            >
              {item.label}
            </Link>
          ))}
          {discord && (
            <a
              href={discord}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium uppercase tracking-wider text-valky-red hover:underline"
            >
              Discord
            </a>
          )}
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/tienda" className="valky-btn-primary text-xs px-4 py-2 hidden sm:inline-flex">
            Comprar
          </Link>
          <button
            type="button"
            className="md:hidden text-valky-white p-2"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            onClick={() => setOpen(!open)}
          >
            {open ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {open && (
        <nav className="md:hidden border-t border-[var(--valky-border)] bg-valky-gunmetal px-4 py-4 flex flex-col gap-3">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium uppercase tracking-wider text-valky-silver"
              onClick={() => setOpen(false)}
            >
              {item.label}
            </Link>
          ))}
          {discord && (
            <a
              href={discord}
              target="_blank"
              rel="noopener noreferrer"
              className="text-sm font-medium uppercase tracking-wider text-valky-red"
            >
              Discord
            </a>
          )}
          <Link
            href="/tienda"
            className="valky-btn-primary text-xs px-4 py-2 text-center"
            onClick={() => setOpen(false)}
          >
            Comprar
          </Link>
        </nav>
      )}
    </header>
  );
}
