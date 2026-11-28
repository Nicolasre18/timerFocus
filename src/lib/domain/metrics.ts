import { addDays, parseISO } from "date-fns";
import { format, fromZonedTime, toZonedTime } from "date-fns-tz";

import { activeIntervals, parseInstant, type Session } from "./session";

export interface Distraction {
  id: string;
  user_id: string;
  session_id: string;
  label: string;
  occurred_at: string;
}

export interface DailyMetrics {
  day: string;
  monitoredSeconds: number;
  focusSeconds: number;
  breakSeconds: number;
  completedFocusSessions: number;
  distractions: number;
}

export interface DaySlice {
  day: string;
  seconds: number;
}

export function localDayKey(instant: Date | string, timeZone: string): string {
  const date = typeof instant === "string" ? parseInstant(instant) : instant;
  return format(toZonedTime(date, timeZone), "yyyy-MM-dd");
}

function zonedMidnight(dayKey: string, timeZone: string): Date {
  return fromZonedTime(`${dayKey}T00:00:00`, timeZone);
}

/** Reparte un intervalo UTC entre días locales, respetando cambios de horario. */
export function splitInterval(
  start: Date,
  end: Date,
  timeZone: string,
): DaySlice[] {
  if (end <= start) return [];

  const slices: DaySlice[] = [];
  let cursor = start;
  let guard = 0;

  while (cursor < end && guard < 366) {
    const day = localDayKey(cursor, timeZone);
    const nextDayKey = format(addDays(parseISO(day), 1), "yyyy-MM-dd");
    const boundary = zonedMidnight(nextDayKey, timeZone);
    const sliceEnd = boundary > end ? end : boundary;
    const seconds = Math.floor((sliceEnd.getTime() - cursor.getTime()) / 1000);
    if (seconds > 0) slices.push({ day, seconds });
    cursor = sliceEnd;
    guard += 1;
  }

  return slices;
}

export function splitSession(session: Session, now: Date, timeZone: string): DaySlice[] {
  return activeIntervals(session, now).flatMap((interval) =>
    splitInterval(interval.start, interval.end, timeZone),
  );
}

/** Sesiones con algún tramo activo en el día local, incluidas las que cruzan medianoche. */
export function sessionsForDay(
  sessions: Session[],
  day: string,
  timeZone: string,
  now: Date = new Date(),
): Session[] {
  return sessions.filter((session) =>
    splitSession(session, now, timeZone).some((slice) => slice.day === day),
  );
}

function emptyMetrics(day: string): DailyMetrics {
  return {
    day,
    monitoredSeconds: 0,
    focusSeconds: 0,
    breakSeconds: 0,
    completedFocusSessions: 0,
    distractions: 0,
  };
}

export function aggregateDays(
  days: string[],
  sessions: Session[],
  distractions: Distraction[],
  timeZone: string,
  now: Date = new Date(),
): DailyMetrics[] {
  const result = new Map(days.map((day) => [day, emptyMetrics(day)]));

  for (const session of sessions) {
    for (const slice of splitSession(session, now, timeZone)) {
      const metrics = result.get(slice.day);
      if (!metrics) continue;
      metrics.monitoredSeconds += slice.seconds;
      if (session.kind === "focus") metrics.focusSeconds += slice.seconds;
      else metrics.breakSeconds += slice.seconds;
    }
    if (session.kind === "focus" && session.status === "completed" && session.ended_at) {
      const day = localDayKey(session.ended_at, timeZone);
      const metrics = result.get(day);
      if (metrics) metrics.completedFocusSessions += 1;
    }
  }

  for (const distraction of distractions) {
    const metrics = result.get(localDayKey(distraction.occurred_at, timeZone));
    if (metrics) metrics.distractions += 1;
  }

  return days.map((day) => result.get(day) ?? emptyMetrics(day));
}

export function aggregateDay(
  day: string,
  sessions: Session[],
  distractions: Distraction[],
  timeZone: string,
  now: Date = new Date(),
): DailyMetrics {
  return aggregateDays([day], sessions, distractions, timeZone, now)[0];
}

export function lastSevenDays(timeZone: string, now: Date = new Date()): string[] {
  const today = parseISO(localDayKey(now, timeZone));
  return Array.from({ length: 7 }, (_, index) =>
    format(addDays(today, index - 6), "yyyy-MM-dd"),
  );
}
