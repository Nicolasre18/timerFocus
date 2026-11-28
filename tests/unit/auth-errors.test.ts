import { describe, expect, it } from "vitest";

import { loginErrorMessage, registrationErrorMessage } from "@/lib/auth-errors";

describe("registrationErrorMessage", () => {
  it("explica el límite de correos de Supabase", () => {
    expect(
      registrationErrorMessage({
        status: 429,
        code: "over_email_send_rate_limit",
        message: "email rate limit exceeded",
      }),
    ).toContain("límite de correos");
  });

  it("explica que el correo ya está registrado", () => {
    expect(
      registrationErrorMessage({
        status: 400,
        code: "user_already_exists",
        message: "User already registered",
      }),
    ).toContain("Ya existe una cuenta");
  });

  it("mantiene un mensaje genérico para errores desconocidos", () => {
    expect(registrationErrorMessage({ message: "otro error" })).toBe(
      "No se pudo crear la cuenta. Revisa los datos e inténtalo de nuevo.",
    );
  });
});

describe("loginErrorMessage", () => {
  it("pide confirmar el correo cuando Supabase lo exige", () => {
    expect(
      loginErrorMessage({ status: 400, code: "email_not_confirmed", message: "Email not confirmed" }),
    ).toContain("Confirma tu correo");
  });
});
