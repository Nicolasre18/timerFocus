import { describe, expect, it } from "vitest";

import { buildCsv, CSV_HEADERS, sessionsToCsv } from "@/lib/domain/csv";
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
    expect(buildCsv([["a,b", 'dice "hola"', "línea\n nueva"]])).toBe(
      `${CSV_HEADERS.join(",")}\r\n"a,b","dice ""hola""","línea\n nueva"`,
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
});
