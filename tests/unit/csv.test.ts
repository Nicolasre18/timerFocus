import { describe, expect, it } from "vitest";

import { buildCsv, CSV_HEADERS, sessionsToCsv, sessionsToCsvRange } from "@/lib/domain/csv";
import type { Session } from "@/lib/domain/session";

const session: Session = {
  id: "s1",
  user_id: "u1",
  kind: "focus",
  status: "completed",
  planned_seconds: 1500,
  started_at: "2026-11-28T10:00:00Z",
  paused_at: null,
  resumed_at: null,
  paused_seconds: 300,
  ended_at: "2026-11-28T10:25:00Z",
};

describe("buildCsv", () => {
  it("escapa comas, comillas y saltos de línea", () => {
    expect(buildCsv([["a,b", 'dice "hola"', "línea\n nueva", "x"]])).toBe(
      `${CSV_HEADERS.join(",")}\r\n"a,b","dice ""hola""","línea\n nueva",x`,
    );
  });
});

describe("sessionsToCsv", () => {
  it("include una fila por sesión con las distractiones asociadas", () => {
    const csv = sessionsToCsv(
      [session],
      [
        {
          id: "d1",
          user_id: "u1",
          session_id: "s1",
          label: "Correo, mensajería",
          occurred_at: "2026-11-28T10:05:00Z",
        },
      ],
      "UTC",
    );
    expect(csv.split("\r\n")).toHaveLength(2);
    expect(csv).toContain('"Correo, mensajería"');
    expect(csv).toContain("25.00,5.00,completed");
  });

  it("soporta rango y etiqueta", () => {
    const csv = sessionsToCsvRange(
      [
        { ...session, id: "s1", tag_id: "t1", started_at: "2026-11-28T10:00:00Z", ended_at: "2026-11-28T10:25:00Z" },
        { ...session, id: "s2", started_at: "2026-11-30T10:00:00Z", ended_at: "2026-11-30T10:25:00Z" },
      ],
      [],
      "UTC",
      "2026-11-28",
      "2026-11-29",
      { t1: "Trabajo" },
    );
    expect(csv.split("\r\n")).toHaveLength(2);
    expect(csv).toContain(",Trabajo,");
    expect(csv).not.toContain("2026-11-30");
  });
});
