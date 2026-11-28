const cookieDomain = process.env.NEXT_PUBLIC_COOKIE_DOMAIN?.trim();

export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const supabasePublishableKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";
export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** Dominio padre opcional para compartir la cookie entre aplicaciones. */
export const cookieOptions = cookieDomain ? { domain: cookieDomain } : {};

export function hasSupabaseConfig(): boolean {
  return supabaseUrl.length > 0 && supabasePublishableKey.length > 0;
}
