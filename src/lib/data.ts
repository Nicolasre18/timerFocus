import { redirect } from "next/navigation";

import type { FocusSettings } from "@/lib/database.types";
import type { Distraction } from "@/lib/domain/metrics";
import type { Session } from "@/lib/domain/session";
import { getVerifiedClaims, createClient } from "@/lib/supabase/server";

export const defaultSettings: FocusSettings = {
  user_id: "",
  focus_minutes: 25,
  break_minutes: 5,
  sound_enabled: true,
  auto_start_break: false,
  timezone: "Europe/Madrid",
  updated_at: "",
};

export async function requireUser(): Promise<string> {
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");
  return claims.sub;
}

export async function getFocusData() {
  const userId = await requireUser();
  const supabase = await createClient();

  const [settingsResult, sessionsResult, distractionsResult] = await Promise.all([
    supabase.from("focus_settings").select("*").maybeSingle(),
    supabase
      .from("focus_sessions")
      .select("*")
      .order("started_at", { ascending: false })
      .limit(1000),
    supabase
      .from("focus_distractions")
      .select("*")
      .order("occurred_at", { ascending: false })
      .limit(1000),
  ]);

  const sessions = (sessionsResult.data ?? []) as Session[];
  const distractions = (distractionsResult.data ?? []) as Distraction[];
  const activeSession =
    sessions.find((session) => session.status === "active" || session.status === "paused") ?? null;

  return {
    userId,
    settings: (settingsResult.data as FocusSettings | null) ?? {
      ...defaultSettings,
      user_id: userId,
    },
    sessions,
    distractions,
    activeSession,
  };
}

export async function getCurrentSettings() {
  const userId = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("focus_settings").select("*").maybeSingle();
  return (data as FocusSettings | null) ?? { ...defaultSettings, user_id: userId };
}
