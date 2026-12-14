import { sessionsToCsv, sessionsToCsvRange } from "@/lib/domain/csv";
import { getCurrentSettings, getHistoryData, getHistoryTags, isDayKey, requireUser } from "@/lib/data";
import { localDayKey, sessionsForDay } from "@/lib/domain/metrics";

export async function GET(request: Request) {
  try {
    await requireUser();
  } catch {
    return new Response("No autorizado", { status: 401 });
  }

  const url = new URL(request.url);
  const date = url.searchParams.get("date") ?? "";
  const from = url.searchParams.get("from") ?? "";
  const to = url.searchParams.get("to") ?? "";
  const isRange = Boolean(from || to);
  if (isRange ? !isDayKey(from) || !isDayKey(to) : !isDayKey(date)) {
    return new Response(isRange ? "Rango inválido" : "Fecha inválida", { status: 400 });
  }
  const [start, end] = isRange ? [from, to].sort() : [date, date];
  const { timezone: timeZone } = await getCurrentSettings();
  const [{ sessions, distractions }, tags] = await Promise.all([
    getHistoryData(start, end, timeZone, isRange ? "started" : "overlap"),
    getHistoryTags(),
  ]);
  const tagNames = Object.fromEntries(tags.map((tag) => [tag.id, tag.name]));

  if (isRange) {
    const csvBody = sessionsToCsvRange(sessions, distractions, timeZone, from, to, tagNames);
    const rowCount = csvBody.split("\r\n").length - 1;
    if (rowCount <= 0) return new Response("No hay datos para este rango", { status: 404 });
    const csv = `\uFEFF${csvBody}`;
    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="focus-${from}-a-${to}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  }

  const daySessions = sessionsForDay(sessions, date, timeZone)
    .slice()
    .sort((a, b) => a.started_at.localeCompare(b.started_at));
  const dayDistractions = distractions.filter((item) => localDayKey(item.occurred_at, timeZone) === date);
  if (daySessions.length === 0) return new Response("No hay datos para este día", { status: 404 });

  const csv = `\uFEFF${sessionsToCsv(daySessions, dayDistractions, timeZone, { day: date, tagNames })}`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="focus-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
