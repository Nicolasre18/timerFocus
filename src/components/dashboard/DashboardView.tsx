import { addDays, format, parseISO } from "date-fns";
import { fromZonedTime } from "date-fns-tz";

import { activeIntervals, formatClock, parseInstant, type Session } from "@/lib/domain/session";
import type { DailyMetrics, Distraction } from "@/lib/domain/metrics";

function minutes(seconds: number) {
  return `${Math.round(seconds / 60)} min`;
}

function dayBounds(day: string, timeZone: string) {
  const next = format(addDays(parseISO(day), 1), "yyyy-MM-dd");
  return {
    start: fromZonedTime(`${day}T00:00:00`, timeZone),
    end: fromZonedTime(`${next}T00:00:00`, timeZone),
  };
}

function DayRibbon({
  day,
  timeZone,
  sessions,
  distractions,
  now,
}: {
  day: string;
  timeZone: string;
  sessions: Session[];
  distractions: Distraction[];
  now: Date;
}) {
  const { start, end } = dayBounds(day, timeZone);
  const span = end.getTime() - start.getTime();
  const percent = (instant: Date) => ((instant.getTime() - start.getTime()) / span) * 100;

  return (
    <section className="rounded-2xl border border-surface-2 bg-surface p-5">
      <h2 className="text-2xl uppercase">Cinta del día</h2>
      <div className="relative mt-5 h-16 overflow-hidden rounded-lg bg-graphite" role="img" aria-label="Bloques de enfoque, descanso y distracciones del día">
        {[0, 25, 50, 75, 100].map((mark) => (
          <span key={mark} className="absolute top-0 h-full border-l border-surface-2" style={{ left: `${mark}%` }} />
        ))}
        {sessions.flatMap((session) =>
          activeIntervals(session, now).map((interval, index) => {
            const from = interval.start < start ? start : interval.start;
            const to = interval.end > end ? end : interval.end;
            if (to <= from) return null;
            return (
              <span
                key={`${session.id}-${index}`}
                title={session.kind === "focus" ? "Enfoque" : "Descanso"}
                className="absolute top-3 h-7 rounded-sm"
                style={{
                  left: `${percent(from)}%`,
                  width: `${percent(to) - percent(from)}%`,
                  background: session.kind === "focus" ? "#E3A33C" : "#4F7F78",
                }}
              />
            );
          }),
        )}
        {distractions
          .filter((item) => {
            const instant = parseInstant(item.occurred_at);
            return instant >= start && instant < end;
          })
          .map((item) => (
            <span
              key={item.id}
              title={`Distracción: ${item.label}`}
              className="absolute bottom-0 h-3 w-0.5 bg-alert"
              style={{ left: `${percent(parseInstant(item.occurred_at))}%` }}
            />
          ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-muted">
        <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span>
      </div>
    </section>
  );
}

function Trend({ items }: { items: DailyMetrics[] }) {
  const max = Math.max(1, ...items.map((item) => item.focusSeconds + item.breakSeconds));
  const width = 720;
  const height = 180;
  const barWidth = 56;
  const gap = (width - items.length * barWidth) / (items.length + 1);

  return (
    <section className="rounded-2xl border border-surface-2 bg-surface p-5">
      <h2 className="text-2xl uppercase">Tendencia de 7 días</h2>
      <svg viewBox={`0 0 ${width} ${height + 28}`} className="mt-4 w-full" role="img" aria-label="Minutos de enfoque y descanso de los últimos siete días">
        {items.map((item, index) => {
          const x = gap + index * (barWidth + gap);
          const focusHeight = (item.focusSeconds / max) * height;
          const breakHeight = (item.breakSeconds / max) * height;
          return (
            <g key={item.day}>
              <rect x={x} y={height - focusHeight} width={barWidth} height={focusHeight} fill="#E3A33C" rx="3" />
              <rect x={x} y={height - focusHeight - breakHeight} width={barWidth} height={breakHeight} fill="#4F7F78" rx="3" />
              <text x={x + barWidth / 2} y={height + 20} textAnchor="middle" fill="#9BA3A8" fontSize="12">
                {item.day.slice(5)}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex gap-4 text-xs text-muted">
        <span className="flex items-center gap-2"><i className="h-2 w-2 bg-amber" /> Enfoque</span>
        <span className="flex items-center gap-2"><i className="h-2 w-2 bg-teal" /> Descanso</span>
      </div>
    </section>
  );
}

export function DashboardView({
  day,
  timeZone,
  metrics,
  week,
  sessions,
  distractions,
}: {
  day: string;
  timeZone: string;
  metrics: DailyMetrics;
  week: DailyMetrics[];
  sessions: Session[];
  distractions: Distraction[];
}) {
  const previous = format(addDays(parseISO(day), -1), "yyyy-MM-dd");
  const next = format(addDays(parseISO(day), 1), "yyyy-MM-dd");

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.3em] text-muted">Resumen</p>
          <h1 className="text-4xl uppercase">Panel del día</h1>
          <div className="mt-2 flex items-center gap-3 text-sm text-muted">
            <a href={`/dashboard?date=${previous}`} className="hover:text-amber">← Anterior</a>
            <span className="text-ink">{day}</span>
            <a href={`/dashboard?date=${next}`} className="hover:text-amber">Siguiente →</a>
          </div>
        </div>
        <a href={`/api/export?date=${day}`} className="rounded-lg border border-surface-2 px-4 py-2 text-sm hover:border-amber hover:text-amber">
          Exportar CSV
        </a>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {[
          { label: "Tiempo monitoreado", value: minutes(metrics.monitoredSeconds) },
          { label: "Enfoque", value: minutes(metrics.focusSeconds) },
          { label: "Descanso", value: minutes(metrics.breakSeconds) },
          { label: "Enfoques completados", value: String(metrics.completedFocusSessions) },
          { label: "Distracciones", value: String(metrics.distractions) },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-surface-2 bg-surface p-4">
            <p className="text-xs uppercase tracking-wider text-muted">{card.label}</p>
            <p className="display mt-1 text-3xl text-amber">{card.value}</p>
          </div>
        ))}
      </section>
      <p className="text-xs text-muted">El tiempo monitoreado solo cubre las sesiones registradas, no el tiempo total de pantalla del equipo.</p>

      <DayRibbon day={day} timeZone={timeZone} sessions={sessions} distractions={distractions} now={new Date()} />
      <Trend items={week} />

      <section className="rounded-2xl border border-surface-2 bg-surface p-5">
        <h2 className="text-2xl uppercase">Historial</h2>
        <ul className="mt-4 divide-y divide-surface-2 text-sm">
          {sessions.map((session) => (
            <li key={session.id} className="flex flex-wrap justify-between gap-3 py-3">
              <div>
                <span className="text-ink">{session.kind === "focus" ? "Enfoque" : "Descanso"}</span>
                <span className="ml-3 text-muted">{new Date(session.started_at).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
              <span className="text-muted">
                {formatClock(session.planned_seconds)} planificados · {session.status === "completed" ? "completado" : session.status === "stopped" ? "detenido" : session.status}
              </span>
            </li>
          ))}
          {sessions.length === 0 && <li className="py-3 text-muted">Sin sesiones. Empieza un enfoque para verlo aquí.</li>}
        </ul>
      </section>
    </div>
  );
}
