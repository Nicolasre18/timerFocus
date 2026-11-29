"use client";

import { addDays, format, parseISO } from "date-fns";
import { fromZonedTime } from "date-fns-tz";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { deleteSessionAction } from "@/app/actions/session";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import type { FocusTag } from "@/lib/database.types";
import { goalProgress } from "@/lib/domain/goals";
import { activeIntervals, formatClock, parseInstant, type Session } from "@/lib/domain/session";
import type { DailyMetrics, Distraction } from "@/lib/domain/metrics";

function minutes(seconds: number) { return `${Math.round(seconds / 60)} min`; }

function dayBounds(day: string, timeZone: string) {
  const next = format(addDays(parseISO(day), 1), "yyyy-MM-dd");
  return { start: fromZonedTime(`${day}T00:00:00`, timeZone), end: fromZonedTime(`${next}T00:00:00`, timeZone) };
}

function DayRibbon({ day, timeZone, sessions, distractions, now }: { day: string; timeZone: string; sessions: Session[]; distractions: Distraction[]; now: Date }) {
  const { start, end } = dayBounds(day, timeZone);
  const span = end.getTime() - start.getTime();
  const percent = (instant: Date) => ((instant.getTime() - start.getTime()) / span) * 100;
  return (
    <Panel>
      <h2 className="text-2xl uppercase">Cinta del día</h2>
      <div className="relative mt-5 h-16 overflow-hidden rounded-lg bg-graphite" role="img" aria-label="Bloques de enfoque, descanso y distracciones del día">
        {[0, 25, 50, 75, 100].map((mark) => <span key={mark} className="absolute top-0 h-full border-l border-surface-2" style={{ left: `${mark}%` }} />)}
        {sessions.flatMap((session) =>
          activeIntervals(session, now).map((interval, index) => {
            const from = interval.start < start ? start : interval.start;
            const to = interval.end > end ? end : interval.end;
            if (to <= from) return null;
            return <span key={`${session.id}-${index}`} title={session.kind === "focus" ? "Enfoque" : "Descanso"} className="absolute top-3 h-7 rounded-sm" style={{ left: `${percent(from)}%`, width: `${percent(to) - percent(from)}%`, background: session.kind === "focus" ? "#E3A33C" : "#4F7F78" }} />;
          }),
        )}
        {distractions.filter((item) => { const instant = parseInstant(item.occurred_at); return instant >= start && instant < end; }).map((item) => (
          <span key={item.id} title={`Distracción: ${item.label}`} className="absolute bottom-0 h-3 w-0.5 bg-alert" style={{ left: `${percent(parseInstant(item.occurred_at))}%` }} />
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-muted"><span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div>
    </Panel>
  );
}

function Trend({ items }: { items: DailyMetrics[] }) {
  const max = Math.max(1, ...items.map((item) => item.focusSeconds + item.breakSeconds));
  const width = 720; const height = 180; const barWidth = 56; const gap = (width - items.length * barWidth) / (items.length + 1);
  return (
    <Panel>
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
              <text x={x + barWidth / 2} y={height + 20} textAnchor="middle" fill="#9BA3A8" fontSize="12">{item.day.slice(5)}</text>
            </g>
          );
        })}
      </svg>
      <div className="mt-2 flex gap-4 text-xs text-muted"><span className="flex items-center gap-2"><i className="h-2 w-2 bg-amber" /> Enfoque</span><span className="flex items-center gap-2"><i className="h-2 w-2 bg-teal" /> Descanso</span></div>
    </Panel>
  );
}

export function DashboardView({
  day, timeZone, metrics, week, sessions, distractions, tags, dailyGoalMinutes, streak,
}: {
  day: string; timeZone: string; metrics: DailyMetrics; week: DailyMetrics[]; sessions: Session[]; distractions: Distraction[]; tags: FocusTag[]; dailyGoalMinutes: number; streak: number;
}) {
  const router = useRouter();
  const [kindFilter, setKindFilter] = useState<"all" | "focus" | "break">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | Session["status"]>("all");
  const [tagFilter, setTagFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [from, setFrom] = useState(day);
  const [to, setTo] = useState(day);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);

  const previous = format(addDays(parseISO(day), -1), "yyyy-MM-dd");
  const next = format(addDays(parseISO(day), 1), "yyyy-MM-dd");
  const goal = goalProgress(metrics, dailyGoalMinutes);
  const tagNames = useMemo(() => Object.fromEntries(tags.map((t) => [t.id, t.name])), [tags]);

  const filtered = sessions.filter((s) => (kindFilter === "all" || s.kind === kindFilter) && (statusFilter === "all" || s.status === statusFilter) && (tagFilter === "all" || s.tag_id === tagFilter));
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageItems = filtered.slice((page - 1) * pageSize, page * pageSize);

  const byTag = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions) {
      if (s.kind !== "focus" || !s.tag_id) continue;
      map.set(s.tag_id, (map.get(s.tag_id) ?? 0) + s.planned_seconds);
    }
    return tags.map((t) => ({ name: t.name, minutes: Math.round((map.get(t.id) ?? 0) / 60) })).filter((x) => x.minutes > 0);
  }, [sessions, tags]);

  const onDelete = async (id: string) => {
    setBusyId(id);
    await deleteSessionAction(id);
    setBusyId(null);
    setConfirmId(null);
    router.refresh();
  };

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
        <div className="flex flex-wrap items-end gap-2 text-sm">
          <label className="text-muted">Desde <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="ml-1 rounded border border-surface-2 bg-graphite px-2 py-1 text-ink" /></label>
          <label className="text-muted">Hasta <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="ml-1 rounded border border-surface-2 bg-graphite px-2 py-1 text-ink" /></label>
          <a href={`/api/export?from=${from}&to=${to}`} className="rounded-lg border border-surface-2 px-4 py-2 text-sm hover:border-amber hover:text-amber">Exportar CSV</a>
        </div>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {[
          { label: "Tiempo monitoreado", value: minutes(metrics.monitoredSeconds) },
          { label: "Enfoque", value: minutes(metrics.focusSeconds) },
          { label: "Descanso", value: minutes(metrics.breakSeconds) },
          { label: "Enfoques completados", value: String(metrics.completedFocusSessions) },
          { label: "Distracciones", value: String(metrics.distractions) },
          { label: "Racha", value: `${streak} día${streak === 1 ? "" : "s"}` },
        ].map((card) => (
          <div key={card.label} className="rounded-xl border border-surface-2 bg-surface p-4">
            <p className="text-xs uppercase tracking-wider text-muted">{card.label}</p>
            <p className="display mt-1 text-3xl text-amber">{card.value}</p>
          </div>
        ))}
      </section>

      <Panel>
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl uppercase">Meta diaria</h2>
            <p className="text-sm text-muted">{minutes(goal.focusSeconds)} de {dailyGoalMinutes} min</p>
          </div>
          <span className={`text-sm ${goal.completed ? "text-teal" : "text-muted"}`}>{goal.completed ? "Cumplida" : `${Math.round(goal.ratio * 100)}%`}</span>
        </div>
        <div className="mt-3 h-3 rounded-full bg-graphite"><div className="h-3 rounded-full bg-amber transition-all" style={{ width: `${goal.ratio * 100}%` }} /></div>
      </Panel>

      <p className="text-xs text-muted">El tiempo monitoreado solo cubre las sesiones registradas, no el tiempo total de pantalla del equipo.</p>
      <DayRibbon day={day} timeZone={timeZone} sessions={sessions} distractions={distractions} now={new Date()} />
      <Trend items={week} />

      <Panel>
        <h2 className="text-2xl uppercase">Tiempo por etiqueta</h2>
        <ul className="mt-3 space-y-2 text-sm">
          {byTag.map((item) => <li key={item.name} className="flex justify-between border-b border-surface-2 pb-2"><span>{item.name}</span><span className="text-muted">{item.minutes} min</span></li>)}
          {byTag.length === 0 && <li className="text-muted">Sin etiquetas en sesiones de enfoque.</li>}
        </ul>
      </Panel>

      <Panel>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="text-2xl uppercase">Historial</h2>
          <div className="flex flex-wrap gap-2 text-sm">
            <select value={kindFilter} onChange={(e) => { setKindFilter(e.target.value as "all" | "focus" | "break"); setPage(1); }} className="rounded border border-surface-2 bg-graphite px-2 py-1"><option value="all">Todos los tipos</option><option value="focus">Enfoque</option><option value="break">Descanso</option></select>
            <select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as "all" | Session["status"]); setPage(1); }} className="rounded border border-surface-2 bg-graphite px-2 py-1"><option value="all">Todos los estados</option><option value="completed">Completado</option><option value="stopped">Detenido</option><option value="active">Activo</option><option value="paused">Pausado</option></select>
            <select value={tagFilter} onChange={(e) => { setTagFilter(e.target.value); setPage(1); }} className="rounded border border-surface-2 bg-graphite px-2 py-1"><option value="all">Todas las etiquetas</option>{tags.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>
          </div>
        </div>
        <ul className="mt-4 divide-y divide-surface-2 text-sm">
          {pageItems.map((session) => (
            <li key={session.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <div>
                <span className="text-ink">{session.kind === "focus" ? "Enfoque" : "Descanso"}</span>
                {session.tag_id && tagNames[session.tag_id] && <span className="ml-2 text-amber">{tagNames[session.tag_id]}</span>}
                <span className="ml-3 text-muted">{new Date(session.started_at).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-muted">{formatClock(session.planned_seconds)} · {session.status === "completed" ? "completado" : session.status === "stopped" ? "detenido" : session.status}</span>
                {confirmId === session.id ? (
                  <>
                    <Button variant="danger" disabled={busyId === session.id} onClick={() => void onDelete(session.id)}>Confirmar</Button>
                    <Button variant="secondary" onClick={() => setConfirmId(null)}>Cancelar</Button>
                  </>
                ) : (
                  <Button variant="ghost" onClick={() => setConfirmId(session.id)}>Eliminar</Button>
                )}
              </div>
            </li>
          ))}
          {pageItems.length === 0 && <li className="py-3 text-muted">Sin sesiones para este filtro.</li>}
        </ul>
        <div className="mt-4 flex items-center justify-between text-sm text-muted">
          <span>Página {page} de {totalPages}</span>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>Anterior</Button>
            <Button variant="secondary" disabled={page >= totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>Siguiente</Button>
          </div>
        </div>
      </Panel>
    </div>
  );
}
