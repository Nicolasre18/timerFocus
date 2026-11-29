import { redirect } from "next/navigation";

import type { FocusSettings, FocusTag } from "@/lib/database.types";
import type { Distraction } from "@/lib/domain/metrics";
import type { Session } from "@/lib/domain/session";
import { getVerifiedClaims, createClient } from "@/lib/supabase/server";

export const defaultSettings: FocusSettings = {
  user_id: "",
  focus_minutes: 25,
  break_minutes: 5,
  long_break_minutes: 15,
  cycles_before_long_break: 4,
  daily_goal_minutes: 120,
  sound_enabled: true,
  sound_name: "bell",
  auto_start_break: false,
  timezone: "Europe/Madrid",
  updated_at: "",
};

export async function requireUser(): Promise<string> {
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");
  return claims.sub;
}

export async function getActiveSession(userId: string): Promise<Session | null> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("focus_sessions")
    .select("*")
    .eq("user_id", userId)
    .in("status", ["active", "paused"])
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data as Session | null) ?? null;
}

export async function getFocusData() {
  const userId = await requireUser();
  const supabase = await createClient();

  const [settingsResult, sessionsResult, distractionsResult, tagsResult] = await Promise.all([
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
    supabase.from("focus_tags").select("*").order("name", { ascending: true }),
  ]);

  const sessions = (sessionsResult.data ?? []) as Session[];
  const distractions = (distractionsResult.data ?? []) as Distraction[];
  const tags = (tagsResult.data ?? []) as FocusTag[];
  const activeSession =
    sessions.find((session) => session.status === "active" || session.status === "paused") ?? null;

  return {
    userId,
    settings: { ...defaultSettings, ...((settingsResult.data as Partial<FocusSettings> | null) ?? {}), user_id: userId },
    sessions,
    distractions,
    tags,
    activeSession,
  };
}

export async function getCurrentSettings() {
  const userId = await requireUser();
  const supabase = await createClient();
  const { data } = await supabase.from("focus_settings").select("*").maybeSingle();
  return { ...defaultSettings, ...((data as Partial<FocusSettings> | null) ?? {}), user_id: userId } as FocusSettings;
}
