import { describe, expect, it } from "vitest";

import {
  activeIntervals,
  formatClock,
  isExpired,
  remainingSeconds,
  type Session,
} from "@/lib/domain/session";

const at = (value: string) => new Date(value);
const base: Session = {
  id: "session-1",
  user_id: "user-1",
  kind: "focus",
  status: "active",
  planned_seconds: 1500,
  started_at: "2026-11-28T10:00:00Z",
  paused_at: null,
  resumed_at: null,
  paused_seconds: 0,
  ended_at: null,
};

describe("remainingSeconds", () => {
  it("calcula el restante con reloj de pared", () => {
    expect(remainingSeconds(base, at("2026-11-28T10:05:00Z"))).toBe(1200);
    expect(remainingSeconds(base, at("2026-11-28T10:20:00Z"))).toBe(300);
  });

  it("congela el restante durante la pausa", () => {
    const paused: Session = {
      ...base,
      status: "paused",
      paused_at: "2026-11-28T10:05:00Z",
    };
    expect(remainingSeconds(paused, at("2026-11-28T10:20:00Z"))).toBe(1200);
  });

  it("no descuenta el tramo pausado tras reanudar", () => {
    const resumed: Session = {
      ...base,
      paused_at: "2026-11-28T10:05:00Z",
      resumed_at: "2026-11-28T10:20:00Z",
      paused_seconds: 900,
    };
    expect(remainingSeconds(resumed, at("2026-11-28T10:25:00Z"))).toBe(900);
  });

  it("detecta la expiración solo en sesiones activas", () => {
    expect(isExpired(base, at("2026-11-28T10:25:01Z"))).toBe(true);
    expect(isExpired({ ...base, status: "paused", paused_at: "2026-11-28T10:05:00Z" }, at("2026-11-28T11:00:00Z"))).toBe(false);
  });
});

describe("activeIntervals", () => {
  it("conserva todas las pausas y no las cuenta como tiempo activo", () => {
    const twicePaused: Session = {
      ...base,
      status: "completed",
      ended_at: "2026-11-28T10:50:00Z",
      paused_at: "2026-11-28T10:25:00Z",
      resumed_at: "2026-11-28T10:35:00Z",
      paused_seconds: 1500,
      pause_periods: [
        { start: "2026-11-28T10:05:00Z", end: "2026-11-28T10:20:00Z" },
        { start: "2026-11-28T10:25:00Z", end: "2026-11-28T10:35:00Z" },
      ],
    };
    const intervals = activeIntervals(twicePaused, at("2026-11-28T11:00:00Z"));
    const activeSeconds = intervals.reduce(
      (total, interval) => total + (interval.end.getTime() - interval.start.getTime()) / 1000,
      0,
    );
    expect(intervals).toHaveLength(3);
    expect(activeSeconds).toBe(1500);
    expect(remainingSeconds(twicePaused, at("2026-11-28T10:50:00Z"))).toBe(0);
  });

  it("devuelve dos tramos cuando hubo una pausa y reanudación", () => {
    const resumed: Session = {
      ...base,
      paused_at: "2026-11-28T10:05:00Z",
      resumed_at: "2026-11-28T10:20:00Z",
      paused_seconds: 900,
      status: "completed",
      ended_at: "2026-11-28T10:45:00Z",
    };
    const intervals = activeIntervals(resumed, at("2026-11-28T11:00:00Z"));
    expect(intervals).toHaveLength(2);
    expect(intervals[0].end.toISOString()).toBe("2026-11-28T10:05:00.000Z");
    expect(intervals[1].start.toISOString()).toBe("2026-11-28T10:20:00.000Z");
  });
});

describe("formatClock", () => {
  it("muestra minutos y segundos, y horas cuando hace falta", () => {
    expect(formatClock(1500)).toBe("25:00");
    expect(formatClock(3661)).toBe("1:01:01");
    expect(formatClock(-5)).toBe("00:00");
  });
});
