import { connection } from "next/server";

import { DashboardView } from "@/components/dashboard/DashboardView";
import { aggregateDay, aggregateDays, lastSevenDays, sessionsForDay } from "@/lib/domain/metrics";
import { calculateStreak } from "@/lib/domain/goals";
import { getFocusData } from "@/lib/data";

export const instant = false;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  await connection();
  const { date } = await searchParams;
  const { settings, sessions, distractions, tags } = await getFocusData();
  const timeZone = settings.timezone;
  const days = lastSevenDays(timeZone);
  const selected = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : days[6];
  const weekDays = days.includes(selected) ? days : [...days.slice(1), selected].sort();
  const streak = calculateStreak(days, sessions, distractions, timeZone, settings.daily_goal_minutes);

  return (
    <DashboardView
      day={selected}
      timeZone={timeZone}
      metrics={aggregateDay(selected, sessions, distractions, timeZone)}
      week={aggregateDays(weekDays, sessions, distractions, timeZone)}
      sessions={sessionsForDay(sessions, selected, timeZone)}
      distractions={distractions}
      tags={tags}
      dailyGoalMinutes={settings.daily_goal_minutes}
      streak={streak}
    />
  );
}
