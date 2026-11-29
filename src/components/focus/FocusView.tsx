"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import {
  completeSessionAction,
  createTagAction,
  logDistractionAction,
  pauseSessionAction,
  resumeSessionAction,
  settleExpiredAction,
  startSessionAction,
  stopSessionAction,
  type ActionResult,
} from "@/app/actions/session";
import { Dial } from "@/components/focus/Dial";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import type { FocusSettings, FocusTag } from "@/lib/database.types";
import { getCycleState } from "@/lib/domain/cycles";
import type { Distraction } from "@/lib/domain/metrics";
import { formatClock, remainingSeconds, type Session } from "@/lib/domain/session";
import { announce, requestNotificationPermission } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/client";

export function FocusView({
  userId,
  settings,
  sessions,
  distractions,
  activeSession,
  tags,
}: {
  userId: string;
  settings: FocusSettings;
  sessions: Session[];
  distractions: Distraction[];
  activeSession: Session | null;
  tags: FocusTag[];
}) {
  const router = useRouter();
  const session = activeSession;
  const sessionDistractions = distractions.filter((item) => item.session_id === activeSession?.id);
  const [now, setNow] = useState(() => new Date());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showDistraction, setShowDistraction] = useState(false);
  const [label, setLabel] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [newTag, setNewTag] = useState("");
  const [immersive, setImmersive] = useState(() => {
    if (typeof window === "undefined") return false;
    return window.localStorage.getItem("focus-immersive") === "1";
  });
  const [completedFlash, setCompletedFlash] = useState(false);
  const completedRef = useRef(false);

  useEffect(() => {
    window.localStorage.setItem("focus-immersive", immersive ? "1" : "0");
  }, [immersive]);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 250);
    const onVisible = () => setNow(new Date());
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  useEffect(() => {
    let active = true;
    void settleExpiredAction().then((result) => {
      if (!active) return;
      if (result.ok && result.data > 0) {
        setNotice("Había un bloque vencido: se marcó como completado.");
        announce("Bloque vencido", "El bloque terminó mientras no estabas en la página.", settings.sound_enabled, settings.sound_name);
      }
      router.refresh();
    });
    return () => {
      active = false;
    };
  }, [router, settings.sound_enabled, settings.sound_name]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`focus-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "focus_sessions", filter: `user_id=eq.${userId}` }, () => router.refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "focus_distractions", filter: `user_id=eq.${userId}` }, () => router.refresh())
      .on("postgres_changes", { event: "*", schema: "public", table: "focus_tags", filter: `user_id=eq.${userId}` }, () => router.refresh())
      .subscribe();
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [router, userId]);

  const remaining = session ? remainingSeconds(session, now) : settings.focus_minutes * 60;
  const kind = session?.kind ?? "idle";
  const total = session?.planned_seconds ?? settings.focus_minutes * 60;
  const canRegisterDistraction = session?.kind === "focus" && session.status === "active";
  const cycle = useMemo(() => getCycleState(sessions, {
    cyclesBeforeLongBreak: settings.cycles_before_long_break,
    longBreakMinutes: settings.long_break_minutes,
    breakMinutes: settings.break_minutes,
  }), [sessions, settings.break_minutes, settings.cycles_before_long_break, settings.long_break_minutes]);

  useEffect(() => {
    document.title = session && session.status === "active" ? `${formatClock(remaining)} · Focus Timer` : "Focus Timer";
  }, [remaining, session]);

  useEffect(() => {
    if (!session || session.status !== "active" || remaining > 0 || completedRef.current) {
      if (remaining > 0) completedRef.current = false;
      return;
    }
    completedRef.current = true;
    setCompletedFlash(true);
    void completeSessionAction().then((result) => {
      if (result.ok) {
        const body = session.kind === "focus" ? "Terminó el enfoque." : "Terminó el descanso.";
        setNotice(body);
        announce("Bloque completado", body, settings.sound_enabled, settings.sound_name);
        router.refresh();
        window.setTimeout(() => setCompletedFlash(false), 1800);
      } else {
        completedRef.current = false;
        setCompletedFlash(false);
      }
    });
  }, [remaining, router, session, settings.sound_enabled, settings.sound_name]);

  const run = useCallback(async (action: () => Promise<ActionResult>, success?: string) => {
    setBusy(true);
    setError(null);
    const result = await action();
    setBusy(false);
    if (!result.ok) {
      setError(result.error);
      return false;
    }
    if (success) setNotice(success);
    router.refresh();
    return true;
  }, [router]);

  const start = useCallback((nextKind: "focus" | "break") => {
    requestNotificationPermission();
    void run(() => startSessionAction(nextKind, nextKind === "focus" ? selectedTag || null : null), nextKind === "focus" ? "Enfoque iniciado." : "Descanso iniciado.");
  }, [run, selectedTag]);

  const togglePause = useCallback(() => {
    if (session?.status === "active") void run(pauseSessionAction, "Sesión pausada.");
    if (session?.status === "paused") void run(resumeSessionAction, "Sesión reanudada.");
  }, [run, session?.status]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) return;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.code === "Space") {
        event.preventDefault();
        togglePause();
      }
      if (event.key.toLowerCase() === "s" && !session) {
        event.preventDefault();
        start("focus");
      }
      if (event.key.toLowerCase() === "d" && canRegisterDistraction) {
        event.preventDefault();
        setShowDistraction(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canRegisterDistraction, session, start, togglePause]);

  const submitDistraction = (event: React.FormEvent) => {
    event.preventDefault();
    const value = label.trim();
    if (!value || value.length > 80) {
      setError("Escribe una etiqueta de hasta 80 caracteres.");
      return;
    }
    void run(() => logDistractionAction(value), "Distracción registrada.").then((ok) => {
      if (ok) {
        setLabel("");
        setShowDistraction(false);
      }
    });
  };

  const addTag = async () => {
    const name = newTag.trim();
    if (!name) return;
    setBusy(true);
    const result = await createTagAction(name);
    setBusy(false);
    if (!result.ok) { setError(result.error); return; }
    setSelectedTag(result.data.id);
    setNewTag("");
    router.refresh();
  };

  const dialState = completedFlash ? "completed" : session?.status === "paused" ? "paused" : session?.status === "active" ? "active" : "idle";
  const lastSession = sessions.find((item) => item.status === "completed" || item.status === "stopped");
  const currentTag = tags.find((t) => t.id === session?.tag_id)?.name;

  return (
    <div className={`mx-auto grid max-w-5xl gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:py-12 ${immersive ? "max-w-3xl lg:grid-cols-1" : ""}`}>
      <section className="rounded-2xl border border-surface-2 bg-surface p-6 shadow-xl sm:p-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-muted">Sesión {session?.kind === "focus" ? `· Ciclo ${cycle.currentCycle} de ${settings.cycles_before_long_break}` : ""}</p>
            <h1 className="text-4xl uppercase">
              {session?.kind === "focus" ? "Enfoque" : session?.kind === "break" ? "Descanso" : "Listo para empezar"}
            </h1>
            {currentTag && <p className="text-sm text-amber">{currentTag}</p>}
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-surface-2 px-3 py-1 text-xs uppercase tracking-widest text-muted">
              {session?.status === "paused" ? "En pausa" : session?.status === "active" ? "En curso" : "Sin sesión"}
            </span>
            <Button variant="ghost" onClick={() => setImmersive((v) => !v)} aria-pressed={immersive}>
              {immersive ? "Salir de inmersión" : "Modo inmersión"}
            </Button>
          </div>
        </div>

        <Dial progress={total > 0 ? remaining / total : 0} time={formatClock(remaining)} label={session?.status === "paused" ? "Pausado" : "Restante"} kind={kind} state={dialState} />

        {!session && (
          <div className="mt-6 space-y-3 max-w-md mx-auto">
            <label className="block text-sm text-muted">
              Etiqueta (opcional)
              <div className="mt-1 flex gap-2">
                <select value={selectedTag} onChange={(e) => setSelectedTag(e.target.value)} className="w-full rounded-lg border border-surface-2 bg-graphite px-3 py-2 text-sm text-ink">
                  <option value="">Sin etiqueta</option>
                  {tags.map((tag) => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
                </select>
              </div>
            </label>
            <div className="flex gap-2">
              <input aria-label="Nueva etiqueta" value={newTag} onChange={(e) => setNewTag(e.target.value)} maxLength={80} placeholder="Nueva etiqueta" className="w-full rounded-lg border border-surface-2 bg-graphite px-3 py-2 text-sm" />
              <Button variant="secondary" onClick={() => void addTag()} disabled={busy || !newTag.trim()}>Crear</Button>
            </div>
          </div>
        )}

        <div className="mt-8 hidden sm:flex flex-wrap justify-center gap-3">
          {!session && (
            <>
              <Button disabled={busy} onClick={() => start("focus")}>Iniciar enfoque</Button>
              <Button variant="secondary" disabled={busy} onClick={() => start("break")}>Iniciar descanso</Button>
            </>
          )}
          {session?.status === "active" && <Button disabled={busy} onClick={() => void run(pauseSessionAction, "Sesión pausada.")}>Pausar</Button>}
          {session?.status === "paused" && <Button disabled={busy} onClick={() => void run(resumeSessionAction, "Sesión reanudada.")}>Reanudar</Button>}
          {session && <Button variant="secondary" disabled={busy} onClick={() => void run(stopSessionAction, "Sesión detenida.")}>Detener</Button>}
        </div>

        <p className="mt-4 text-center text-xs text-muted hidden sm:block">Atajos: Espacio pausa/reanuda · S inicia enfoque · D registra distracción</p>
        <div className="sr-only" aria-live="polite">{notice ?? error ?? ""}</div>
        {notice && <p className="mt-6 text-center text-sm text-teal">{notice}</p>}
        {error && <p role="alert" className="mt-6 text-center text-sm text-alert">{error}</p>}
      </section>

      {!immersive && (
        <aside className="space-y-6">
          <Panel>
            <h2 className="text-2xl uppercase">Distracciones</h2>
            <p className="mt-1 text-xs text-muted">Solo durante un enfoque activo.</p>
            {canRegisterDistraction && (
              <Button variant="secondary" className="mt-4 w-full" onClick={() => setShowDistraction((open) => !open)}>Me distraje</Button>
            )}
            {showDistraction && canRegisterDistraction && (
              <form onSubmit={submitDistraction} className="mt-3 space-y-2">
                <input aria-label="Etiqueta de la distracción" maxLength={80} value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Ej. Mensajería" className="w-full rounded-lg border border-surface-2 bg-graphite px-3 py-2 text-sm" />
                <Button type="submit" disabled={busy} className="w-full">Guardar</Button>
              </form>
            )}
            <ul className="mt-4 space-y-2 text-sm">
              {sessionDistractions.map((item) => (
                <li key={item.id} className="flex justify-between gap-2 border-b border-surface-2 pb-2">
                  <span>{item.label}</span>
                  <time className="text-muted">{new Date(item.occurred_at).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}</time>
                </li>
              ))}
              {sessionDistractions.length === 0 && <li className="text-muted">Sin distracciones registradas.</li>}
            </ul>
          </Panel>

          <Panel>
            <h2 className="text-2xl uppercase">Último bloque</h2>
            {lastSession ? (
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex justify-between"><dt className="text-muted">Tipo</dt><dd>{lastSession.kind === "focus" ? "Enfoque" : "Descanso"}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Estado</dt><dd>{lastSession.status === "completed" ? "Completado" : "Detenido"}</dd></div>
                <div className="flex justify-between"><dt className="text-muted">Inicio</dt><dd>{new Date(lastSession.started_at).toLocaleString("es")}</dd></div>
              </dl>
            ) : (
              <p className="mt-3 text-sm text-muted">Todavía no hay sesiones.</p>
            )}
          </Panel>
        </aside>
      )}

      <div className="sm:hidden fixed inset-x-0 bottom-0 z-40 border-t border-surface-2 bg-surface/95 backdrop-blur p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-5xl gap-2">
          {!session && <Button className="flex-1" disabled={busy} onClick={() => start("focus")}>Enfoque</Button>}
          {!session && <Button variant="secondary" className="flex-1" disabled={busy} onClick={() => start("break")}>Descanso</Button>}
          {session?.status === "active" && <Button className="flex-1" disabled={busy} onClick={() => void run(pauseSessionAction, "Sesión pausada.")}>Pausar</Button>}
          {session?.status === "paused" && <Button className="flex-1" disabled={busy} onClick={() => void run(resumeSessionAction, "Sesión reanudada.")}>Reanudar</Button>}
          {session && <Button variant="secondary" className="flex-1" disabled={busy} onClick={() => void run(stopSessionAction, "Sesión detenida.")}>Detener</Button>}
          {canRegisterDistraction && <Button variant="secondary" disabled={busy} onClick={() => setShowDistraction(true)}>Me distraje</Button>}
        </div>
      </div>
      <div className="sm:hidden h-20" aria-hidden="true" />
    </div>
  );
}
