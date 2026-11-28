/** Solo permite rutas internas relativas al origen de la app. */
export function safeInternalPath(value: string | null, fallback = "/focus"): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}
