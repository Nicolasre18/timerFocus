import { connection } from "next/server";
import { addDays, format, parseISO } from "date-fns";

import { DashboardView } from "@/components/dashboard/DashboardView";
import { aggregateDay, aggregateDays, lastSevenDays, localDayKey, sessionsForDay } from "@/lib/domain/metrics";
import { calculateStreak } from "@/lib/domain/goals";
import { getCurrentSettings, getHistoryData, getHistoryTags, isDayKey } from "@/lib/data";

export const instant = false;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  await connection();
  const { date } = await searchParams;
  const settings = await getCurrentSettings();
  const timeZone = settings.timezone;
  const days = lastSevenDays(timeZone);
  const today = days[6];
  const selected = date && isDayKey(date) ? date : today;
  const weekDays = days.includes(selected) ? days : [...days.slice(1), selected].sort();
  const streakStart = format(addDays(parseISO(today), -365), "yyyy-MM-dd");
  const [history, selectedHistory, streakHistory, tags] = await Promise.all([
    getHistoryData(days[0], today, timeZone),
    days.includes(selected) ? null : getHistoryData(selected, selected, timeZone),
    getHistoryData(streakStart, today, timeZone, "streak"),
    getHistoryTags(),
  ]);
  const { sessions, distractions } = history;
  const selectedSessions = selectedHistory?.sessions ?? sessions;
  const selectedDistractions = selectedHistory?.distractions ?? distractions;
  const streak = calculateStreak(days, streakHistory.sessions, streakHistory.distractions, timeZone, settings.daily_goal_minutes);
  const metrics = aggregateDay(selected, selectedSessions, selectedDistractions, timeZone);
  const week = aggregateDays(weekDays, sessions, distractions, timeZone);

  return (
    <DashboardView
      day={selected}
      timeZone={timeZone}
      metrics={metrics}
      week={week.map((item) => item.day === selected ? metrics : item)}
      sessions={sessionsForDay(selectedSessions, selected, timeZone)}
      distractions={selectedDistractions.filter((item) => localDayKey(item.occurred_at, timeZone) === selected)}
      tags={tags}
      dailyGoalMinutes={settings.daily_goal_minutes}
      streak={streak}
    />
  );
}
