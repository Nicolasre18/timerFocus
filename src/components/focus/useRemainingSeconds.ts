"use client";

import { useCallback, useSyncExternalStore } from "react";

import { parseInstant, remainingSeconds, type Session } from "@/lib/domain/session";

export function useRemainingSeconds(session: Session | null, fallback: number, renderedAt: number) {
  const subscribe = useCallback((notify: () => void) => {
    if (session?.status !== "active") return () => {};
    const activeSession = session;
    const startedAt = parseInstant(activeSession.started_at).getTime();
    let timeout: number | undefined;

    function schedule() {
      window.clearTimeout(timeout);
      const now = Date.now();
      if (document.hidden || remainingSeconds(activeSession, new Date(now)) === 0) return;
      const elapsedInSecond = ((now - startedAt) % 1000 + 1000) % 1000;
      timeout = window.setTimeout(update, 1000 - elapsedInSecond);
    }

    function update() {
      notify();
      schedule();
    }

    schedule();
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timeout);
      document.removeEventListener("visibilitychange", update);
    };
  }, [session]);

  return useSyncExternalStore(
    subscribe,
    () => session ? remainingSeconds(session, new Date()) : fallback,
    () => session ? remainingSeconds(session, new Date(renderedAt)) : fallback,
  );
}
