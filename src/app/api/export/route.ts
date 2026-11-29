import { sessionsToCsv, sessionsToCsvRange } from "@/lib/domain/csv";
import { getFocusData, requireUser } from "@/lib/data";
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
  const { settings, sessions, distractions, tags } = await getFocusData();
  const timeZone = settings.timezone;
  const tagNames = Object.fromEntries(tags.map((tag) => [tag.id, tag.name]));

  if (from || to) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to)) {
      return new Response("Rango inválido", { status: 400 });
    }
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

  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return new Response("Fecha inválida", { status: 400 });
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
