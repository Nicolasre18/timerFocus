import { redirect } from "next/navigation";
import { cache } from "react";
import { addDays, format, parseISO } from "date-fns";
import { fromZonedTime } from "date-fns-tz";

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

export const requireUser = cache(async (): Promise<string> => {
  const claims = await getVerifiedClaims();
  if (!claims?.sub) redirect("/login");
  return claims.sub;
});

export const getRequestTime = cache(() => Date.now());

export const getActiveSession = cache(async (userId: string): Promise<Session | null> => {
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
});

export async function getCycleProgress(
  supabase: Awaited<ReturnType<typeof createClient>>,
  settings: Pick<FocusSettings, "cycles_before_long_break" | "long_break_minutes">,
) {
  const { data: lastBreak, error: breakError } = await supabase
    .from("focus_sessions")
    .select("started_at")
    .eq("status", "completed")
    .eq("kind", "break")
    .gte("planned_seconds", settings.long_break_minutes * 60)
    .order("started_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (breakError) throw breakError;

  const completedFocus = supabase
    .from("focus_sessions")
    .select("id")
    .eq("status", "completed")
    .eq("kind", "focus")
    .limit(settings.cycles_before_long_break);
  if (lastBreak) completedFocus.gt("started_at", lastBreak.started_at);
  const { data, error } = await completedFocus;
  if (error) throw error;
  return data.length;
}

export async function getTimerData() {
  const userId = await requireUser();
  const supabase = await createClient();
  const [settings, activeSession, lastBlock, tagList] = await Promise.all([
    getCurrentSettings(),
    getActiveSession(userId),
    supabase.from("focus_sessions").select("kind,status,started_at")
      .in("status", ["completed", "stopped"]).order("started_at", { ascending: false }).limit(1).maybeSingle(),
    supabase.from("focus_tags").select("id,name").order("name"),
  ]);
  if (lastBlock.error) throw lastBlock.error;
  if (tagList.error) throw tagList.error;

  const [completedFocus, distractionList] = await Promise.all([
    getCycleProgress(supabase, settings),
    activeSession?.kind === "focus"
      ? supabase.from("focus_distractions").select("id,label,occurred_at")
        .eq("session_id", activeSession.id).order("occurred_at", { ascending: false })
      : null,
  ]);
  if (distractionList?.error) throw distractionList.error;

  return {
    userId,
    settings,
    activeSession,
    completedFocus,
    lastSession: lastBlock.data,
    tags: tagList.data,
    distractions: distractionList?.data ?? [],
  };
}

export const getCurrentSettings = cache(async () => {
  const userId = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("focus_settings").select("*").maybeSingle();
  if (error) throw error;
  return { ...defaultSettings, ...data, user_id: userId } satisfies FocusSettings;
});

export function isDayKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function historyBounds(from: string, to: string, timeZone: string) {
  const nextDay = format(addDays(parseISO(to), 1), "yyyy-MM-dd");
  return {
    start: fromZonedTime(`${from}T00:00:00`, timeZone).toISOString(),
    end: fromZonedTime(`${nextDay}T00:00:00`, timeZone).toISOString(),
  };
}

const historyPageSize = 250;

async function readHistoryPages<T>(
  readPage: (last: T | undefined) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  while (true) {
    const { data, error } = await readPage(rows.at(-1));
    if (error) throw error;
    if (!data?.length) return rows;
    for (const row of data) rows.push(row);
    if (data.length < historyPageSize) return rows;
  }
}

export const getHistoryTags = cache(async (): Promise<FocusTag[]> => {
  const userId = await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase.from("focus_tags").select("*").eq("user_id", userId).order("name");
  if (error) throw error;
  return data;
});

export async function getHistoryData(
  from: string,
  to: string,
  timeZone: string,
  purpose: "overlap" | "started" | "streak" = "overlap",
) {
  const userId = await requireUser();
  const supabase = await createClient();
  const { start, end } = historyBounds(from, to, timeZone);
  const sessionPages = readHistoryPages<Session>((last) => {
    const query = supabase.from("focus_sessions").select("*").eq("user_id", userId)
      .lt("started_at", end).order("started_at", { ascending: false }).order("id", { ascending: false })
      .limit(historyPageSize);
    if (purpose === "started") query.gte("started_at", start);
    else query.or(`ended_at.is.null,ended_at.gte.${start}`);
    if (purpose === "streak") query.eq("kind", "focus");
    if (last) query.or(`started_at.lt.${last.started_at},and(started_at.eq.${last.started_at},id.lt.${last.id})`);
    return query;
  });

  const distractionPages = purpose === "streak" ? Promise.resolve<Distraction[]>([]) : readHistoryPages<Distraction>((last) => {
    const query = supabase.from("focus_distractions").select("*").eq("user_id", userId)
      .gte("occurred_at", start).lt("occurred_at", end)
      .order("occurred_at", { ascending: false }).order("id", { ascending: false }).limit(historyPageSize);
    if (last) query.or(`occurred_at.lt.${last.occurred_at},and(occurred_at.eq.${last.occurred_at},id.lt.${last.id})`);
    return query;
  });
  const [sessions, distractions] = await Promise.all([sessionPages, distractionPages]);

  if (purpose === "started") {
    // A range export includes the distractions of sessions that continue past its last day.
    const endTime = Date.parse(end);
    const ids = sessions.filter((session) => !session.ended_at || Date.parse(session.ended_at) >= endTime).map((session) => session.id);
    for (let index = 0; index < ids.length; index += 80) {
      const batch = ids.slice(index, index + 80);
      const later = await readHistoryPages<Distraction>((last) => {
        const query = supabase.from("focus_distractions").select("*").eq("user_id", userId)
          .in("session_id", batch).gte("occurred_at", end)
          .order("occurred_at", { ascending: false }).order("id", { ascending: false }).limit(historyPageSize);
        if (last) query.or(`occurred_at.lt.${last.occurred_at},and(occurred_at.eq.${last.occurred_at},id.lt.${last.id})`);
        return query;
      });
      distractions.push(...later);
    }
    distractions.sort((a, b) => Date.parse(b.occurred_at) - Date.parse(a.occurred_at));
  }

  return { sessions, distractions };
}
