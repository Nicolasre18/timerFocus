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
  day?: string,
): string {
  const rows = sessions.map((session) => {
    const labels = distractions
      .filter((distraction) => distraction.session_id === session.id)
      .map((distraction) => distraction.label)
      .join(" | ");
    return [
      day ?? localDayKey(session.started_at, timeZone),
      session.kind === "focus" ? "enfoque" : "descanso",
      parseInstant(session.started_at).toISOString(),
      session.ended_at ? parseInstant(session.ended_at).toISOString() : "",
      (session.planned_seconds / 60).toFixed(2),
      (session.paused_seconds / 60).toFixed(2),
      session.status,
      labels,
    ];
  });
  return buildCsv(rows);
}
