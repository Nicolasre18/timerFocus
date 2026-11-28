"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import {
  completeSessionAction,
  logDistractionAction,
  pauseSessionAction,
  resumeSessionAction,
  settleExpiredAction,
  startSessionAction,
  stopSessionAction,
  type ActionResult,
} from "@/app/actions/session";
import { Dial } from "@/components/focus/Dial";
import type { FocusSettings } from "@/lib/database.types";
import type { Distraction } from "@/lib/domain/metrics";
import { formatClock, remainingSeconds, type Session } from "@/lib/domain/session";
import { announce, requestNotificationPermission } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/client";

const buttonPrimary =
  "rounded-lg bg-amber px-5 py-2.5 font-semibold uppercase tracking-wide text-graphite hover:bg-copper hover:text-ink disabled:opacity-50";
const buttonSecondary =
  "rounded-lg border border-surface-2 px-5 py-2.5 text-ink hover:border-amber hover:text-amber disabled:opacity-50";

export function FocusView({
  userId,
  settings,
  sessions,
  distractions,
  activeSession,
}: {
  userId: string;
  settings: FocusSettings;
  sessions: Session[];
  distractions: Distraction[];
  activeSession: Session | null;
}) {
  const router = useRouter();
  const session = activeSession;
  const sessionDistractions = distractions.filter(
    (item) => item.session_id === activeSession?.id,
  );
  const [now, setNow] = useState(() => new Date());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showDistraction, setShowDistraction] = useState(false);
  const [label, setLabel] = useState("");
  const completedRef = useRef(false);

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
        announce("Bloque vencido", "El bloque terminó mientras no estabas en la página.", settings.sound_enabled);
      }
      router.refresh();
    });
    return () => {
      active = false;
    };
  }, [router, settings.sound_enabled]);

  useEffect(() => {
    const supabase = createClient();
    const channel = supabase
      .channel(`focus-${userId}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "focus_sessions", filter: `user_id=eq.${userId}` },
        () => router.refresh(),
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "focus_distractions", filter: `user_id=eq.${userId}` },
        () => router.refresh(),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [router, userId]);

  const remaining = session
    ? remainingSeconds(session, now)
    : settings.focus_minutes * 60;
  const kind = session?.kind ?? "idle";
  const total = session?.planned_seconds ?? settings.focus_minutes * 60;
  const canRegisterDistraction = session?.kind === "focus" && session.status === "active";

  useEffect(() => {
    document.title = session && session.status === "active"
      ? `${formatClock(remaining)} · Focus Timer`
      : "Focus Timer";
  }, [remaining, session]);

  useEffect(() => {
    if (!session || session.status !== "active" || remaining > 0 || completedRef.current) {
      if (remaining > 0) completedRef.current = false;
      return;
    }
    completedRef.current = true;
    void completeSessionAction().then((result) => {
      if (result.ok) {
        const body = session.kind === "focus" ? "Terminó el enfoque." : "Terminó el descanso.";
        setNotice(body);
        announce("Bloque completado", body, settings.sound_enabled);
        router.refresh();
      } else {
        completedRef.current = false;
      }
    });
  }, [remaining, router, session, settings.sound_enabled]);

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

  const start = (nextKind: "focus" | "break") => {
    requestNotificationPermission();
    void run(() => startSessionAction(nextKind), nextKind === "focus" ? "Enfoque iniciado." : "Descanso iniciado.");
  };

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

  const lastSession = sessions.find((item) => item.status === "completed" || item.status === "stopped");

  return (
    <div className="mx-auto grid max-w-5xl gap-8 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_320px] lg:py-12">
      <section className="rounded-2xl border border-surface-2 bg-surface p-6 shadow-xl sm:p-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.3em] text-muted">Sesión</p>
            <h1 className="text-4xl uppercase">
              {session?.kind === "focus" ? "Enfoque" : session?.kind === "break" ? "Descanso" : "Listo para empezar"}
            </h1>
          </div>
          <span className="rounded-full border border-surface-2 px-3 py-1 text-xs uppercase tracking-widest text-muted">
            {session?.status === "paused" ? "En pausa" : session?.status === "active" ? "En curso" : "Sin sesión"}
          </span>
        </div>

        <Dial
          progress={total > 0 ? remaining / total : 0}
          time={formatClock(remaining)}
          label={session?.status === "paused" ? "Pausado" : "Restante"}
          kind={kind}
        />

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {!session && (
            <>
              <button type="button" disabled={busy} className={buttonPrimary} onClick={() => start("focus")}>
                Iniciar enfoque
              </button>
              <button type="button" disabled={busy} className={buttonSecondary} onClick={() => start("break")}>
                Iniciar descanso
              </button>
            </>
          )}
          {session?.status === "active" && (
            <button type="button" disabled={busy} className={buttonPrimary} onClick={() => void run(pauseSessionAction, "Sesión pausada.")}>
              Pausar
            </button>
          )}
          {session?.status === "paused" && (
            <button type="button" disabled={busy} className={buttonPrimary} onClick={() => void run(resumeSessionAction, "Sesión reanudada.")}>
              Reanudar
            </button>
          )}
          {session && (
            <button type="button" disabled={busy} className={buttonSecondary} onClick={() => void run(stopSessionAction, "Sesión detenida.")}>
              Detener
            </button>
          )}
        </div>

        {notice && <p role="status" className="mt-6 text-center text-sm text-teal">{notice}</p>}
        {error && <p role="alert" className="mt-6 text-center text-sm text-alert">{error}</p>}
      </section>

      <aside className="space-y-6">
        <section className="rounded-2xl border border-surface-2 bg-surface p-5">
          <h2 className="text-2xl uppercase">Distracciones</h2>
          <p className="mt-1 text-xs text-muted">Solo durante un enfoque activo.</p>
          {canRegisterDistraction && (
            <button
              type="button"
              className={`${buttonSecondary} mt-4 w-full`}
              onClick={() => setShowDistraction((open) => !open)}
            >
              Me distraje
            </button>
          )}
          {showDistraction && canRegisterDistraction && (
            <form onSubmit={submitDistraction} className="mt-3 space-y-2">
              <input
                aria-label="Etiqueta de la distracción"
                maxLength={80}
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                placeholder="Ej. Mensajería"
                className="w-full rounded-lg border border-surface-2 bg-graphite px-3 py-2 text-sm"
              />
              <button type="submit" disabled={busy} className={`${buttonPrimary} w-full`}>Guardar</button>
            </form>
          )}
          <ul className="mt-4 space-y-2 text-sm">
            {sessionDistractions.map((item) => (
              <li key={item.id} className="flex justify-between gap-2 border-b border-surface-2 pb-2">
                <span>{item.label}</span>
                <time className="text-muted">
                  {new Date(item.occurred_at).toLocaleTimeString("es", { hour: "2-digit", minute: "2-digit" })}
                </time>
              </li>
            ))}
            {sessionDistractions.length === 0 && <li className="text-muted">Sin distracciones registradas.</li>}
          </ul>
        </section>

        <section className="rounded-2xl border border-surface-2 bg-surface p-5">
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
        </section>
      </aside>
    </div>
  );
}
