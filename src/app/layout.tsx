import type { Metadata } from "next";
import { Rajdhani, Share_Tech_Mono } from "next/font/google";
import { Analytics } from "@/components/Analytics";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getSiteUrl } from "@/lib/site";
import "./globals.css";

const rajdhani = Rajdhani({
  variable: "--font-rajdhani",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const shareTechMono = Share_Tech_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400"],
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: {
    default: "Valky — Cheats premium para Valorant",
    template: "%s | Valky",
  },
  description:
    "Tienda oficial Valky. Cheats premium para Valorant. Pagos seguros con PayPal.",
  icons: { icon: "/logo.svg", apple: "/logo.svg" },
  metadataBase: new URL(siteUrl),
  openGraph: {
    type: "website",
    locale: "es_ES",
    url: siteUrl,
    siteName: "Valky",
    title: "Valky — Cheats premium para Valorant",
    description: "Cheats premium para Valorant. Licencia instantánea y soporte Discord.",
    images: [{ url: "/logo.svg", width: 120, height: 120, alt: "Valky" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Valky — Cheats Valorant",
    description: "Tienda oficial de cheats premium para Valorant.",
    images: ["/logo.svg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className={`${rajdhani.variable} ${shareTechMono.variable} h-full`}>
      <body className="min-h-full flex flex-col antialiased">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
