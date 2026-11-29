export type SessionKind = "focus" | "break";
export type SessionStatus = "active" | "paused" | "completed" | "stopped";

export interface Session {
  id: string;
  user_id: string;
  kind: SessionKind;
  status: SessionStatus;
  planned_seconds: number;
  started_at: string;
  paused_at: string | null;
  resumed_at: string | null;
  paused_seconds: number;
  /** Historial de pausas; `end` es null mientras la sesión sigue pausada. */
  pause_periods?: Array<{ start: string; end: string | null }> | null;
  ended_at: string | null;
  tag_id?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface TimeInterval {
  start: Date;
  end: Date;
}

export function parseInstant(value: string | Date): Date {
  if (value instanceof Date) return value;
  const normalized = value.replace(" ", "T").replace(/([+-]\d{2})$/, "$1:00");
  return new Date(normalized);
}

/** Instante usado para calcular el restante: `paused_at` cuando la sesión está pausada. */
export function referenceTime(session: Session, now: Date): Date {
  return session.status === "paused" && session.paused_at
    ? parseInstant(session.paused_at)
    : now;
}

export function remainingSeconds(session: Session, now: Date): number {
  const reference = referenceTime(session, now).getTime();
  const elapsed = Math.floor(
    (reference - parseInstant(session.started_at).getTime()) / 1000,
  );
  return Math.max(
    0,
    session.planned_seconds - (elapsed - session.paused_seconds),
  );
}

export function isExpired(session: Session, now: Date): boolean {
  return session.status === "active" && remainingSeconds(session, now) <= 0;
}

export function sessionEnd(session: Session, now: Date): Date {
  if (session.ended_at) return parseInstant(session.ended_at);
  return referenceTime(session, now);
}

/** Tramos en los que el reloj de la sesión estuvo corriendo. */
export function activeIntervals(session: Session, now: Date): TimeInterval[] {
  const start = parseInstant(session.started_at);
  const end = sessionEnd(session, now);
  if (end <= start) return [];

  const periods = (session.pause_periods ?? [])
    .map((period) => ({
      start: parseInstant(period.start),
      end: period.end ? parseInstant(period.end) : end,
    }))
    .filter((period) => period.start < end && period.end > start)
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  if (periods.length === 0) {
    const pauseStart = session.paused_at ? parseInstant(session.paused_at) : null;
    if (!pauseStart || pauseStart >= end) return [{ start, end }];
    const intervals: TimeInterval[] = [];
    if (pauseStart > start) intervals.push({ start, end: pauseStart });
    if (session.resumed_at) {
      const resumed = parseInstant(session.resumed_at);
      if (end > resumed) intervals.push({ start: resumed, end });
    }
    return intervals;
  }

  const intervals: TimeInterval[] = [];
  let cursor = start;
  for (const period of periods) {
    const pauseStart = period.start > cursor ? period.start : cursor;
    if (pauseStart > cursor) intervals.push({ start: cursor, end: pauseStart });
    const pauseEnd = period.end > cursor ? period.end : cursor;
    cursor = pauseEnd;
  }
  if (end > cursor) intervals.push({ start: cursor, end });
  return intervals;
}

export function formatClock(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = seconds % 60;
  const pad = (value: number) => value.toString().padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(rest)}`
    : `${pad(minutes)}:${pad(rest)}`;
}
