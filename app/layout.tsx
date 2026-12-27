import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Fichuela: fichas de Primaria listas para imprimir", template: "%s · Fichuela" },
  description:
    "Fichuela ayuda a maestros de 1.º a 3.º a crear fichas adaptadas a su clase para que recuperen sus tardes.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#ffffff" };

export default function Marco({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
