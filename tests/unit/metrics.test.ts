import { fromZonedTime } from "date-fns-tz";
import { describe, expect, it } from "vitest";

import {
  aggregateDay,
  aggregateDays,
  lastSevenDays,
  sessionsForDay,
  splitInterval,
} from "@/lib/domain/metrics";
import type { Session } from "@/lib/domain/session";

const zone = "Europe/Madrid";
const at = (local: string) => fromZonedTime(local, zone);

const midnightSession: Session = {
  id: "s1",
  user_id: "u1",
  kind: "focus",
  status: "completed",
  planned_seconds: 1800,
  started_at: at("2026-11-28T23:40:00").toISOString(),
  paused_at: null,
  resumed_at: null,
  paused_seconds: 0,
  ended_at: at("2026-11-29T00:10:00").toISOString(),
};

describe("splitInterval", () => {
  it("reparte una sesión que cruza medianoche", () => {
    const slices = splitInterval(
      at("2026-11-28T23:40:00"),
      at("2026-11-29T00:10:00"),
      zone,
    );
    expect(slices).toEqual([
      { day: "2026-11-28", seconds: 1200 },
      { day: "2026-11-29", seconds: 600 },
    ]);
  });
});

describe("sessionsForDay", () => {
  it("incluye la sesión en ambos días cuando cruza medianoche", () => {
    expect(sessionsForDay([midnightSession], "2026-11-28", zone)).toEqual([midnightSession]);
    expect(sessionsForDay([midnightSession], "2026-11-29", zone)).toEqual([midnightSession]);
    expect(sessionsForDay([midnightSession], "2026-11-27", zone)).toEqual([]);
  });
});

describe("aggregateDay", () => {
  it("contabiliza cada día en su zona local", () => {
    const first = aggregateDay("2026-11-28", [midnightSession], [], zone);
    const second = aggregateDay("2026-11-29", [midnightSession], [], zone);

    expect(first.focusSeconds).toBe(1200);
    expect(first.monitoredSeconds).toBe(1200);
    expect(first.completedFocusSessions).toBe(0);
    expect(second.focusSeconds).toBe(600);
    expect(second.completedFocusSessions).toBe(1);
  });

  it("devuelve ceros para un día vacío", () => {
    const metrics = aggregateDay("2026-11-20", [midnightSession], [], zone);
    expect(metrics).toEqual({
      day: "2026-11-20",
      monitoredSeconds: 0,
      focusSeconds: 0,
      breakSeconds: 0,
      completedFocusSessions: 0,
      distractions: 0,
    });
  });
});

describe("aggregateDays", () => {
  it("cuenta distracciones por día local", () => {
    const items = aggregateDays(
      ["2026-11-28", "2026-11-29"],
      [],
      [
        {
          id: "d1",
          user_id: "u1",
          session_id: "s1",
          label: "Mensajería",
          occurred_at: at("2026-11-29T00:05:00").toISOString(),
        },
      ],
      zone,
    );
    expect(items.map((item) => item.distractions)).toEqual([0, 1]);
  });
});

describe("lastSevenDays", () => {
  it("incluye siete días y termina en el día actual local", () => {
    const days = lastSevenDays(zone, at("2026-11-28T23:30:00"));
    expect(days).toHaveLength(7);
    expect(days[6]).toBe("2026-11-28");
  });
});
