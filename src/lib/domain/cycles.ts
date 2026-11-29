import type { Session } from "./session";

export interface CycleSettings {
  cyclesBeforeLongBreak: number;
  longBreakMinutes: number;
  breakMinutes: number;
}

export interface CycleState {
  completedFocusInCycle: number;
  currentCycle: number;
  nextIsLongBreak: boolean;
}

export function normalizeCycleSettings(settings: Partial<CycleSettings>): CycleSettings {
  return {
    cyclesBeforeLongBreak: Math.min(12, Math.max(1, Math.floor(settings.cyclesBeforeLongBreak ?? 4))),
    longBreakMinutes: Math.min(60, Math.max(1, Math.floor(settings.longBreakMinutes ?? 15))),
    breakMinutes: Math.min(120, Math.max(1, Math.floor(settings.breakMinutes ?? 5))),
  };
}

function isLongBreak(session: Session, longBreakMinutes: number) {
  return session.kind === "break" && session.planned_seconds >= longBreakMinutes * 60;
}

export function getCycleState(sessions: Session[], settings: Partial<CycleSettings>): CycleState {
  const { cyclesBeforeLongBreak, longBreakMinutes } = normalizeCycleSettings(settings);
  const ordered = sessions
    .filter((session) => session.status === "completed")
    .slice()
    .sort((a, b) => a.started_at.localeCompare(b.started_at));

  let completedFocusInCycle = 0;
  for (const session of ordered) {
    if (session.kind === "focus") {
      completedFocusInCycle += 1;
      if (completedFocusInCycle > cyclesBeforeLongBreak) completedFocusInCycle = cyclesBeforeLongBreak;
    } else if (isLongBreak(session, longBreakMinutes)) {
      completedFocusInCycle = 0;
    }
  }

  return {
    completedFocusInCycle,
    currentCycle: Math.min(cyclesBeforeLongBreak, completedFocusInCycle + 1),
    nextIsLongBreak: completedFocusInCycle >= cyclesBeforeLongBreak,
  };
}

export function nextBreakMinutes(sessions: Session[], settings: Partial<CycleSettings>): number {
  const normalized = normalizeCycleSettings(settings);
  return getCycleState(sessions, normalized).nextIsLongBreak
    ? normalized.longBreakMinutes
    : normalized.breakMinutes;
}
