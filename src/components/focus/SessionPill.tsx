"use client";

import Link from "next/link";
import { useRemainingSeconds } from "@/components/focus/useRemainingSeconds";
import { formatClock, type Session } from "@/lib/domain/session";

export function SessionPill({ session, renderedAt }: { session: Session; renderedAt: number }) {
  const remaining = useRemainingSeconds(session, 0, renderedAt);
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
