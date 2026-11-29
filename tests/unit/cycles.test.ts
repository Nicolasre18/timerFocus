import { describe, expect, it } from "vitest";

import { getCycleState, nextBreakMinutes } from "@/lib/domain/cycles";
import type { Session } from "@/lib/domain/session";

const focus = (id: string, started: string): Session => ({
  id,
  user_id: "u1",
  kind: "focus",
  status: "completed",
  planned_seconds: 1500,
  started_at: started,
  paused_at: null,
  resumed_at: null,
  paused_seconds: 0,
  ended_at: started,
});

const brk = (id: string, started: string, minutes: number): Session => ({
  ...focus(id, started),
  kind: "break",
  planned_seconds: minutes * 60,
});

describe("cycles", () => {
  it("cuenta el ciclo normal", () => {
    const state = getCycleState([focus("1", "2026-01-01T10:00:00Z"), focus("2", "2026-01-01T11:00:00Z")], {
      cyclesBeforeLongBreak: 4,
      longBreakMinutes: 15,
      breakMinutes: 5,
    });
    expect(state.completedFocusInCycle).toBe(2);
    expect(state.currentCycle).toBe(3);
    expect(state.nextIsLongBreak).toBe(false);
  });

  it("marca descanso largo al completar el ciclo", () => {
    const sessions = [focus("1", "t1"), focus("2", "t2"), focus("3", "t3"), focus("4", "t4")];
    const minutes = nextBreakMinutes(sessions, { cyclesBeforeLongBreak: 4, longBreakMinutes: 15, breakMinutes: 5 });
    expect(minutes).toBe(15);
  });

  it("reinicia tras descanso largo", () => {
    const sessions = [focus("1", "t1"), focus("2", "t2"), focus("3", "t3"), focus("4", "t4"), brk("b", "t5", 15)];
    const state = getCycleState(sessions, { cyclesBeforeLongBreak: 4, longBreakMinutes: 15, breakMinutes: 5 });
    expect(state.completedFocusInCycle).toBe(0);
    expect(state.currentCycle).toBe(1);
  });
});
