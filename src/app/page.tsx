import { redirect } from "next/navigation";

import { getVerifiedClaims } from "@/lib/supabase/server";

export const instant = false;

export default async function Home() {
  const claims = await getVerifiedClaims();
  redirect(claims?.sub ? "/focus" : "/login");
}
