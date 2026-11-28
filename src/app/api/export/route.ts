import { sessionsToCsv } from "@/lib/domain/csv";
import { getFocusData, requireUser } from "@/lib/data";
import { localDayKey, sessionsForDay } from "@/lib/domain/metrics";

export async function GET(request: Request) {
  try {
    await requireUser();
  } catch {
    return new Response("No autorizado", { status: 401 });
  }

  const date = new URL(request.url).searchParams.get("date") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return new Response("Fecha inválida", { status: 400 });
  }

  const { settings, sessions, distractions } = await getFocusData();
  const timeZone = settings.timezone;
  const daySessions = sessionsForDay(sessions, date, timeZone)
    .slice()
    .sort((a, b) => a.started_at.localeCompare(b.started_at));
  const dayDistractions = distractions.filter(
    (item) => localDayKey(item.occurred_at, timeZone) === date,
  );

  if (daySessions.length === 0) {
    return new Response("No hay datos para este día", { status: 404 });
  }

  const csv = `\uFEFF${sessionsToCsv(daySessions, dayDistractions, timeZone, date)}`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="focus-${date}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
