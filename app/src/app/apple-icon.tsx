import { ImageResponse } from "next/og";

// Ícone da tela inicial do iPhone (PNG): o mesmo desenho de icon.svg.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  const barra = { width: 17, height: 84, borderRadius: 9, background: "#ffffff" };
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#5b6b7a", display: "flex", alignItems: "center", justifyContent: "center", gap: 34 }}>
        <div style={barra} />
        <div style={barra} />
      </div>
    ),
    size,
  );
}
