import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { AbrirSemInternet } from "@/components/abrir-sem-internet";
import { SCRIPT_DO_TEMA } from "@/lib/tema";
import "./globals.css";

// Proposta de design: Inter nos títulos (600/700) e no corpo (400/500).
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Entre Sessões",
  description: "O registro diário do paciente vira um resumo para o profissional antes de cada consulta.",
  // Fase de testes: fora dos buscadores. Rever quando o app abrir ao público.
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, title: "Entre Sessões", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f7fa" },
    { media: "(prefers-color-scheme: dark)", color: "#0e1a30" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_DO_TEMA }} />
      </head>
      <body>
        {children}
        <AbrirSemInternet />
      </body>
    </html>
  );
}
