import { DashboardView } from "@/components/dashboard/DashboardView";
import { aggregateDay, aggregateDays, lastSevenDays, sessionsForDay } from "@/lib/domain/metrics";
import { getFocusData } from "@/lib/data";

export const instant = false;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date } = await searchParams;
  const { settings, sessions, distractions } = await getFocusData();
  const timeZone = settings.timezone;
  const days = lastSevenDays(timeZone);
  const selected = date && /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : days[6];
  const weekDays = days.includes(selected) ? days : [...days.slice(1), selected].sort();

  return (
    <DashboardView
      day={selected}
      timeZone={timeZone}
      metrics={aggregateDay(selected, sessions, distractions, timeZone)}
      week={aggregateDays(weekDays, sessions, distractions, timeZone)}
      sessions={sessionsForDay(sessions, selected, timeZone)}
      distractions={distractions}
    />
  );
}
