"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import {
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
import { useRemainingSeconds } from "@/components/focus/useRemainingSeconds";
import { Button } from "@/components/ui/Button";
import type { getTimerData } from "@/lib/data";
import { formatClock, type Session } from "@/lib/domain/session";
import { announce, requestNotificationPermission } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/client";

const immersiveKey = "focus-immersive";
const immersiveEvent = "focus-immersive-change";
const fieldClass = "min-w-0 rounded-lg border border-white/15 bg-graphite px-3 py-2.5 text-sm text-ink";

function subscribeToImmersion(notify: () => void) {
  window.addEventListener(immersiveEvent, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(immersiveEvent, notify);
    window.removeEventListener("storage", notify);
  };
}

function TimerDial({
  session, fallback, renderedAt, completed, onElapsed,
}: {
  session: Session | null;
  fallback: number;
  renderedAt: number;
  completed: boolean;
  onElapsed: (kind: Session["kind"]) => void;
}) {
  const remaining = useRemainingSeconds(session, fallback, renderedAt);
  const running = session?.status === "active";
  const expiredId = useRef<string | null>(null);

  useEffect(() => {
    document.title = running ? `${formatClock(remaining)} · Focus Timer` : "Focus Timer";
    return () => { document.title = "Focus Timer"; };
  }, [remaining, running]);

  useEffect(() => {
    if (!running || remaining > 0 || expiredId.current === session.id) return;
    expiredId.current = session.id;
    onElapsed(session.kind);
  }, [running, remaining, session, onElapsed]);

  const state = completed ? "completed" : running ? "active" : session ? "paused" : "idle";
  return (
    <Dial
      time={formatClock(completed ? 0 : remaining)}
      progress={completed ? 0 : remaining / (session?.planned_seconds ?? fallback)}
      label={completed ? "Bloque completado" : running ? "Tiempo restante" : session ? "En pausa" : "Duración de enfoque"}
      kind={session?.kind ?? "idle"}
      state={state}
    />
  );
}

export function FocusView({
  userId, settings, distractions, activeSession: session, tags, lastSession, completedFocus, renderedAt,
}: Awaited<ReturnType<typeof getTimerData>> & { renderedAt: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [distractionSession, setDistractionSession] = useState<string | null>(null);
  const distractionInput = useRef<HTMLInputElement>(null);
  const [label, setLabel] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [newTag, setNewTag] = useState("");
  const [showTagForm, setShowTagForm] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [completionError, setCompletionError] = useState(false);
  const completing = useRef(false);
  const completionTimeout = useRef<number | undefined>(undefined);
  const immersive = useSyncExternalStore(
    subscribeToImmersion,
    () => window.localStorage.getItem(immersiveKey) === "1",
    () => false,
  );

  const distractionTarget = session?.kind === "focus" && session.status === "active" ? session.id : null;
  const showDistraction = distractionTarget !== null && distractionSession === distractionTarget;
  const currentTag = tags.find((tag) => tag.id === session?.tag_id)?.name;
  const cycleTotal = settings.cycles_before_long_break;
  const nextLongBreak = completedFocus >= cycleTotal;
  const currentCycle = Math.min(completedFocus + 1, cycleTotal);
  const nextBreakMinutes = nextLongBreak ? settings.long_break_minutes : settings.break_minutes;
  const dateTime = new Intl.DateTimeFormat("es", {
    timeZone: settings.timezone, dateStyle: "medium", timeStyle: "short",
  });
  const clockTime = new Intl.DateTimeFormat("es", {
    timeZone: settings.timezone, hour: "2-digit", minute: "2-digit",
  });

  useEffect(() => {
    const supabase = createClient();
    const refresh = () => router.refresh();
    const filter = `user_id=eq.${userId}`;
    const channel = supabase
      .channel(`focus-${userId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "focus_sessions", filter }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "focus_distractions", filter }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "focus_tags", filter }, refresh)
      .subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [router, userId]);

  useEffect(() => {
    if (showDistraction) distractionInput.current?.focus();
  }, [showDistraction]);

  useEffect(() => () => window.clearTimeout(completionTimeout.current), []);

  const finish = useCallback(async (kind: Session["kind"]) => {
    if (completing.current) return;
    completing.current = true;
    setCompletionError(false);
    try {
      const result = await settleExpiredAction();
      if (!result.ok) {
        setCompletionError(true);
        return;
      }
      if (result.data > 0) {
        const message = kind === "focus" ? "Terminó el enfoque." : "Terminó el descanso.";
        setCompleted(true);
        setNotice(message);
        announce("Bloque completado", message, settings.sound_enabled, settings.sound_name);
        window.clearTimeout(completionTimeout.current);
        completionTimeout.current = window.setTimeout(() => setCompleted(false), 1800);
      }
      if (result.data === 0) router.refresh();
    } catch {
      setCompletionError(true);
    } finally {
      completing.current = false;
    }
  }, [router, settings.sound_enabled, settings.sound_name]);

  const run = useCallback(async <T,>(action: () => Promise<ActionResult<T>>, message?: string) => {
    if (busyRef.current) return null;
    busyRef.current = true;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const result = await action();
      if (!result.ok) {
        setError(result.error);
        return null;
      }
      if (message) setNotice(message);
      return result;
    } catch {
      setError("No se pudo completar la acción. Inténtalo de nuevo.");
      return null;
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }, []);

  const start = useCallback((kind: Session["kind"]) => {
    if (busyRef.current) return;
    requestNotificationPermission();
    void run(
      () => startSessionAction(kind, kind === "focus" ? selectedTag || null : null),
      kind === "focus" ? "Enfoque iniciado." : "Descanso iniciado.",
    );
  }, [run, selectedTag]);

  const togglePause = useCallback(() => {
    if (session?.status === "active") void run(pauseSessionAction, "Sesión pausada.");
    if (session?.status === "paused") void run(resumeSessionAction, "Sesión reanudada.");
  }, [run, session?.status]);

  const openDistraction = useCallback(() => {
    if (!distractionTarget) return;
    setLabel("");
    setDistractionSession(distractionTarget);
  }, [distractionTarget]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const element = event.target;
      if (element instanceof HTMLElement &&
        (element.isContentEditable || element.closest("input, textarea, select"))) return;
      if (event.defaultPrevented || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
      if (event.code === "Space" && session &&
        !(element instanceof HTMLElement && element.closest("button, a, summary"))) {
        event.preventDefault();
        togglePause();
      }
      if (event.key.toLowerCase() === "s" && !session) start("focus");
      if (event.key.toLowerCase() === "d" && distractionTarget && !showDistraction) openDistraction();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [distractionTarget, session, start, togglePause, showDistraction, openDistraction]);

  async function submitDistraction(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = label.trim();
    if (!value) return;
    if (await run(() => logDistractionAction(value), "Distracción registrada.")) {
      setLabel("");
      setDistractionSession(null);
    }
  }

  async function submitTag(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = newTag.trim();
    if (!name) return;
    const result = await run(() => createTagAction(name), "Etiqueta creada.");
    if (result) {
      setSelectedTag(result.data.id);
      setNewTag("");
      setShowTagForm(false);
    }
  }

  return (
    <main
      data-focus-immersive={immersive ? "" : undefined}
      className={`mx-auto grid gap-5 px-4 pt-5 pb-28 sm:px-6 sm:py-10 ${immersive ? "max-w-3xl" : "max-w-6xl lg:grid-cols-[minmax(0,1fr)_18rem]"}`}
    >
      <section className="relative min-w-0 rounded-[1.75rem] border border-white/10 bg-surface p-4 sm:p-8">
        <header className="flex flex-wrap items-start justify-between gap-2">
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold leading-tight sm:text-4xl">
              {session?.kind === "break" ? "Descanso" : "Enfoque"}
            </h1>
            {currentTag && <p className="mt-1 break-words text-sm text-amber">{currentTag}</p>}
          </div>
          <Button
            variant="ghost"
            className="min-h-11"
            aria-pressed={immersive}
            onClick={() => {
              window.localStorage.setItem(immersiveKey, immersive ? "0" : "1");
              window.dispatchEvent(new Event(immersiveEvent));
            }}
          >
            {immersive ? "Salir de inmersión" : "Modo inmersión"}
          </Button>
        </header>

        <div className="mt-4 sm:mt-6">
          <TimerDial session={session} fallback={settings.focus_minutes * 60} renderedAt={renderedAt} completed={completed} onElapsed={finish} />
        </div>

        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-white/10 bg-graphite/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur sm:static sm:mt-5 sm:border-0 sm:bg-transparent sm:p-0">
          <div className="mx-auto flex max-w-md justify-center gap-2 max-sm:[&>button]:flex-1 max-sm:[&>button]:px-2! max-sm:[&>button]:text-sm! sm:gap-3">
            {session ? (
              <>
                <Button className="min-h-11 grow sm:grow-0" disabled={busy} onClick={togglePause}>
                  {session.status === "paused" ? "Reanudar" : "Pausar"}
                </Button>
                <Button variant="secondary" className="min-h-11 grow sm:grow-0" disabled={busy} onClick={() => void run(stopSessionAction, "Sesión detenida.")}>
                  Detener
                </Button>
              </>
            ) : (
              <>
                <Button className="min-h-11 grow sm:grow-0" disabled={busy} onClick={() => start("focus")}>
                  Iniciar enfoque
                </Button>
                <Button variant="secondary" className="min-h-11 grow sm:grow-0" disabled={busy} onClick={() => start("break")}>
                  Descanso <span className="ml-1 text-muted">· {nextBreakMinutes} min</span>
                </Button>
              </>
            )}
          </div>
        </div>

        {!session && (
          <div className="mx-auto mt-5 max-w-sm border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-x-2">
              <label htmlFor="focus-tag" className="text-sm text-muted">Etiqueta opcional</label>
              <Button variant="ghost" className="min-h-11" aria-expanded={showTagForm} onClick={() => setShowTagForm((open) => !open)}>
                {showTagForm ? "Cancelar" : "Crear etiqueta"}
              </Button>
            </div>
            <select id="focus-tag" value={selectedTag} onChange={(event) => setSelectedTag(event.target.value)} className={`w-full ${fieldClass}`}>
              <option value="">Sin etiqueta</option>
              {tags.map((tag) => <option key={tag.id} value={tag.id}>{tag.name}</option>)}
            </select>
            {showTagForm && (
              <form onSubmit={submitTag} className="mt-2 flex gap-2">
                <input aria-label="Nueva etiqueta" value={newTag} onChange={(event) => setNewTag(event.target.value)} maxLength={80} placeholder="Ej. Estudio" className={`flex-1 ${fieldClass}`} />
                <Button type="submit" disabled={busy || !newTag.trim()}>Guardar</Button>
              </form>
            )}
          </div>
        )}

        {distractionTarget && (
          <div className="mx-auto mt-3 max-w-sm text-center">
            <Button variant="ghost" className="min-h-11" aria-expanded={showDistraction} onClick={showDistraction ? () => setDistractionSession(null) : openDistraction}>
              {showDistraction ? "Cancelar distracción" : "Me distraje"}
            </Button>
            {showDistraction && (
              <form onSubmit={submitDistraction} className="flex flex-wrap gap-2 text-left">
                <label className="w-full text-sm text-muted" htmlFor="distraction-label">¿Qué te distrajo?</label>
                <input id="distraction-label" ref={distractionInput} value={label} onChange={(event) => setLabel(event.target.value)} maxLength={80} placeholder="Ej. Mensajería" className={`flex-1 ${fieldClass}`} />
                <Button type="submit" disabled={busy || !label.trim()}>Guardar</Button>
              </form>
            )}
          </div>
        )}

        {!immersive && <p className="mt-5 hidden text-center text-xs text-muted sm:block">Espacio · Pausar o reanudar  S · Iniciar  D · Registrar distracción</p>}
        <p role="status" className={notice ? "mt-3 text-center text-sm text-[#a1d7c4]" : "sr-only"}>{notice}</p>
        {error && <p role="alert" className="mt-3 text-center text-sm text-[#ffab99]">{error}</p>}
        {completionError && session?.status === "active" && (
          <div className="mt-3 text-center">
            <p role="alert" className="text-sm text-[#ffab99]">No se pudo cerrar el bloque.</p>
            <Button variant="ghost" onClick={() => void finish(session.kind)}>Reintentar</Button>
          </div>
        )}
      </section>

      {!immersive && (
        <aside className="grid content-start gap-4 sm:grid-cols-2 lg:grid-cols-1">
          <section className="min-w-0 rounded-2xl border border-white/10 bg-surface p-5">
            <h2 className="text-xl font-semibold">Ciclo de enfoque</h2>
            <div className="my-3 flex gap-1.5" aria-hidden="true">
              {Array.from({ length: cycleTotal }, (_, index) => (
                <span key={index} className={`h-2 min-w-0 flex-1 rounded-full ${index < completedFocus ? "bg-amber" : index + 1 === currentCycle && session?.kind === "focus" ? "bg-amber/45" : "bg-white/10"}`} />
              ))}
            </div>
            <p className="text-sm text-ink">{completedFocus} de {cycleTotal} bloques completados</p>
            <p className="mt-1 text-sm text-muted">Próximo descanso{nextLongBreak ? " largo" : ""} · {nextBreakMinutes} min</p>
          </section>

          <section className="min-w-0 rounded-2xl border border-white/10 bg-surface p-5">
            <h2 className="text-xl font-semibold">Último bloque</h2>
            {lastSession ? (
              <>
                <p className="mt-2 text-sm text-ink">
                  {lastSession.kind === "focus" ? "Enfoque" : "Descanso"} · {lastSession.status === "completed" ? "Completado" : "Detenido"}
                </p>
                <time dateTime={lastSession.started_at} className="mt-1 block text-sm text-muted">{dateTime.format(new Date(lastSession.started_at))}</time>
              </>
            ) : <p className="mt-2 text-sm text-muted">Todavía no hay sesiones.</p>}
          </section>

          {session?.kind === "focus" && (
            <section className="min-w-0 rounded-2xl border border-white/10 bg-surface p-5">
              <h2 className="text-xl font-semibold">Distracciones</h2>
              {distractions.length ? (
                <ul className="mt-2 divide-y divide-white/10">
                  {distractions.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-2 py-2 text-sm">
                      <span className="min-w-0 break-words">{item.label}</span>
                      <time dateTime={item.occurred_at} className="shrink-0 text-muted">{clockTime.format(new Date(item.occurred_at))}</time>
                    </li>
                  ))}
                </ul>
              ) : <p className="mt-2 text-sm text-muted">Sin distracciones registradas.</p>}
            </section>
          )}
        </aside>
      )}
    </main>
  );
}
