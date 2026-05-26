"use client";

import { useState } from "react";
import Image from "next/image";
import { adminLogin } from "@/app/actions";

export default function AdminLoginPage() {
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const res = await adminLogin(password);
      if (res.success) {
        window.location.href = "/admin/dashboard";
      } else {
        setError(res.error ?? "Contraseña incorrecta");
        setLoading(false);
      }
    } catch {
      setError("Ocurrió un error inesperado al iniciar sesión.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center sm:px-6 min-h-[70vh] flex items-center justify-center">
      <div className="valky-card p-8 w-full">
        <div className="relative mb-6 mx-auto w-fit group">
          <div className="absolute inset-0 rounded-full bg-valky-red/10 blur-md opacity-80 group-hover:bg-valky-red/20 transition-all duration-300 scale-95" />
          <Image
            src="/logo.svg"
            alt="Logo Valky"
            width={64}
            height={64}
            className="relative h-16 w-16 object-contain"
          />
        </div>
        <h1 className="text-xl font-bold uppercase tracking-widest text-valky-white">
          Panel de Control
        </h1>
        <p className="mt-2 text-xs uppercase tracking-widest text-valky-red">
          Acceso Administrador
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-6">
          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold uppercase tracking-wider text-left text-valky-muted mb-2"
            >
              Contraseña Secreta
            </label>
            <input
              type="password"
              id="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full border border-[var(--valky-border)] bg-valky-black/60 px-4 py-3 font-mono text-sm text-valky-white placeholder-valky-muted/50 focus:border-valky-red focus:outline-none transition-colors"
              style={{
                clipPath:
                  "polygon(0 0, calc(100% - 6px) 0, 100% 6px, 100% 100%, 6px 100%, 0 calc(100% - 6px))",
              }}
            />
          </div>

          {error && (
            <p className="text-sm text-valky-red" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="valky-btn-primary w-full disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Autenticando..." : "Ingresar"}
          </button>
        </form>
      </div>
    </div>
  );
}
