import { addDays, format, parseISO } from "date-fns";

import { aggregateDays, type DailyMetrics, type Distraction } from "./metrics";
import type { Session } from "./session";

export function goalProgress(metrics: Pick<DailyMetrics, "focusSeconds">, dailyGoalMinutes: number) {
  const goalSeconds = Math.max(0, dailyGoalMinutes) * 60;
  const focusSeconds = Math.max(0, metrics.focusSeconds);
  return {
    goalSeconds,
    focusSeconds,
    completed: goalSeconds > 0 && focusSeconds >= goalSeconds,
    ratio: goalSeconds > 0 ? Math.min(1, focusSeconds / goalSeconds) : 0,
  };
}

export function calculateStreak(
  days: string[],
  sessions: Session[],
  distractions: Distraction[],
  timeZone: string,
  dailyGoalMinutes: number,
  now: Date = new Date(),
): number {
  if (days.length === 0 || dailyGoalMinutes <= 0) return 0;
  const today = parseISO(days.reduce((latest, day) => day > latest ? day : latest));
  const streakDays = Array.from({ length: 366 }, (_, index) => format(addDays(today, -index), "yyyy-MM-dd"));
  const metrics = aggregateDays(streakDays, sessions, distractions, timeZone, now);
  const firstIncomplete = metrics.findIndex((day) => !goalProgress(day, dailyGoalMinutes).completed);
  return firstIncomplete === -1 ? metrics.length : firstIncomplete;
}
