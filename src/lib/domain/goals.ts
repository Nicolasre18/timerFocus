import { addDays, format, parseISO } from "date-fns";

import { aggregateDay, type DailyMetrics, type Distraction } from "./metrics";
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
  const sorted = days.slice().sort();
  const today = sorted[sorted.length - 1];
  let streak = 0;
  let cursor = today;

  for (let i = 0; i < 366; i += 1) {
    if (!sorted.includes(cursor)) {
      const metrics = aggregateDay(cursor, sessions, distractions, timeZone, now);
      if (!goalProgress(metrics, dailyGoalMinutes).completed) break;
      streak += 1;
      cursor = format(addDays(parseISO(cursor), -1), "yyyy-MM-dd");
      continue;
    }
    const metrics = aggregateDay(cursor, sessions, distractions, timeZone, now);
    if (!goalProgress(metrics, dailyGoalMinutes).completed) break;
    streak += 1;
    const previous = format(addDays(parseISO(cursor), -1), "yyyy-MM-dd");
    cursor = previous;
  }

  return streak;
}
