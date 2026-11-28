import type { Metadata } from "next";
import "./globals.css";

// La app entera depende de la sesión: no hay una cáscara estática que prerenderizar.
export const instant = false;

export const metadata: Metadata = {
  title: "Focus Timer",
  description: "Temporizador de enfoque y descanso con registro de distracciones.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body className="min-h-full antialiased">{children}</body>
    </html>
  );
}
