import type { MetadataRoute } from "next";

// PWA instalável. "/" leva quem está logado direto ao app (proxy.ts) e mostra a apresentação aos demais.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Entre Sessões",
    short_name: "Entre Sessões",
    description: "O registro diário do paciente vira um resumo para o profissional antes de cada consulta.",
    lang: "pt-BR",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f7f6f3",
    theme_color: "#5b6b7a",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
