"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { formatClock, remainingSeconds, type Session } from "@/lib/domain/session";

export function SessionPill({ session }: { session: Session | null }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!session) return;
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    const onVisible = () => setNow(new Date());
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [session]);

  if (!session) return null;

  const remaining = remainingSeconds(session, now);
  const label = session.kind === "focus" ? "Enfoque" : "Descanso";
  const paused = session.status === "paused";

  return (
    <Link
      href="/focus"
      className="flex items-center gap-2 rounded-full border border-surface-2 bg-graphite px-3 py-1.5 text-xs text-ink hover:border-amber"
      aria-label={`${label} ${paused ? "en pausa" : "en curso"}, ${formatClock(remaining)} restantes. Ir al temporizador`}
    >
      <span className={`h-2 w-2 rounded-full ${paused ? "bg-muted" : session.kind === "focus" ? "bg-amber" : "bg-teal"}`} aria-hidden="true" />
      <span className="uppercase tracking-wider text-muted">{paused ? "Pausa" : label}</span>
      <span className="tabular-nums text-ink">{formatClock(remaining)}</span>
    </Link>
  );
}
