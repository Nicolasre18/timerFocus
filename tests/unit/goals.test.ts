import { describe, expect, it } from "vitest";

import { calculateStreak, goalProgress } from "@/lib/domain/goals";
import type { Session } from "@/lib/domain/session";

const focus = (id: string, day: string, minutes: number): Session => ({
  id,
  user_id: "u1",
  kind: "focus",
  status: "completed",
  planned_seconds: minutes * 60,
  started_at: `${day}T10:00:00Z`,
  paused_at: null,
  resumed_at: null,
  paused_seconds: 0,
  ended_at: `${day}T${String(10 + Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}:00Z`,
});

describe("goalProgress", () => {
  it("calcula progreso parcial y completo", () => {
    expect(goalProgress({ focusSeconds: 3600 }, 120).ratio).toBe(0.5);
    expect(goalProgress({ focusSeconds: 7200 }, 120).completed).toBe(true);
  });
});

describe("calculateStreak", () => {
  it("cuenta racha activa e interrumpida", () => {
    const sessions = [focus("1", "2026-11-26", 120), focus("2", "2026-11-27", 120), focus("3", "2026-11-28", 120)];
    expect(calculateStreak(["2026-11-26", "2026-11-27", "2026-11-28"], sessions, [], "UTC", 120)).toBe(3);
    const broken = [focus("1", "2026-11-26", 120), focus("2", "2026-11-27", 30), focus("3", "2026-11-28", 120)];
    expect(calculateStreak(["2026-11-26", "2026-11-27", "2026-11-28"], broken, [], "UTC", 120)).toBe(1);
  });
});
