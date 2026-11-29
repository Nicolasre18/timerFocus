import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Focus Timer",
    short_name: "Focus",
    description: "Temporizador de enfoque con métricas, etiquetas y ciclos.",
    start_url: "/focus",
    display: "standalone",
    background_color: "#15171A",
    theme_color: "#15171A",
    lang: "es",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  };
}
