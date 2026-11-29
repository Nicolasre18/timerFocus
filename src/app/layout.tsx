import type { Metadata, Viewport } from "next";
import "./globals.css";

// La app entera depende de la sesión: no hay una cáscara estática que prerenderizar.
export const instant = false;

export const metadata: Metadata = {
  title: "Focus Timer",
  description: "Temporizador de enfoque y descanso con registro de distracciones.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#15171A",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
