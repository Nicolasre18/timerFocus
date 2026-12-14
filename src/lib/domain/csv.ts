import type { Distraction } from "./metrics";
import { localDayKey } from "./metrics";
import { parseInstant, type Session } from "./session";

export const CSV_HEADERS = [
  "fecha",
  "tipo",
  "inicio",
  "fin",
  "minutos_planificados",
  "minutos_pausados",
  "estado",
  "etiqueta",
  "distracciones",
];

function escapeCell(value: string | number): string {
  const text = String(value);
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function buildCsv(rows: Array<Array<string | number>>): string {
  return [CSV_HEADERS, ...rows].map((row) => row.map(escapeCell).join(",")).join("\r\n");
}

export function sessionsToCsv(
  sessions: Session[],
  distractions: Distraction[],
  timeZone: string,
  options?: { day?: string; tagNames?: Record<string, string> },
): string {
  const labelsBySession = new Map<string, string[]>();
  for (const distraction of distractions) {
    const labels = labelsBySession.get(distraction.session_id);
    if (labels) labels.push(distraction.label);
    else labelsBySession.set(distraction.session_id, [distraction.label]);
  }

  const rows = sessions.map((session) => {
    const labels = labelsBySession.get(session.id)?.join(" | ") ?? "";
    const tagName = session.tag_id ? options?.tagNames?.[session.tag_id] ?? "" : "";
    return [
      options?.day ?? localDayKey(session.started_at, timeZone),
      session.kind === "focus" ? "enfoque" : "descanso",
      parseInstant(session.started_at).toISOString(),
      session.ended_at ? parseInstant(session.ended_at).toISOString() : "",
      (session.planned_seconds / 60).toFixed(2),
      (session.paused_seconds / 60).toFixed(2),
      session.status,
      tagName,
      labels,
    ];
  });
  return buildCsv(rows);
}

export function sessionsToCsvRange(
  sessions: Session[],
  distractions: Distraction[],
  timeZone: string,
  from: string,
  to: string,
  tagNames?: Record<string, string>,
): string {
  const start = from <= to ? from : to;
  const end = from <= to ? to : from;
  const inRange = sessions.filter((session) => {
    const day = localDayKey(session.started_at, timeZone);
    return day >= start && day <= end;
  });
  return sessionsToCsv(inRange, distractions, timeZone, { tagNames });
}
