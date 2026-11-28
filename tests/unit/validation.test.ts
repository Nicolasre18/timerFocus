import { describe, expect, it } from "vitest";

import {
  isValidEmail,
  isValidPassword,
  isValidTimeZone,
  normalizeLabel,
  parseMinutes,
} from "@/lib/domain/validation";

describe("parseMinutes", () => {
  it("acepta enteros dentro del rango", () => {
    expect(parseMinutes("45", 240)).toBe(45);
    expect(parseMinutes(1, 120)).toBe(1);
  });

  it("rechaza texto, fracciones y valores fuera de rango", () => {
    expect(parseMinutes("0", 240)).toBeNull();
    expect(parseMinutes("241", 240)).toBeNull();
    expect(parseMinutes("12.5", 240)).toBeNull();
    expect(parseMinutes("abc", 240)).toBeNull();
  });
});

describe("normalizeLabel", () => {
  it("recorta espacios y aplica el límite de 80 caracteres", () => {
    expect(normalizeLabel("  Mensajería  ")).toBe("Mensajería");
    expect(normalizeLabel("   ")).toBeNull();
    expect(normalizeLabel("x".repeat(81))).toBeNull();
  });
});

describe("credenciales y zona horaria", () => {
  it("valida correo, contraseña y zona IANA", () => {
    expect(isValidEmail("persona@ejemplo.com")).toBe(true);
    expect(isValidEmail("sin-arroba")).toBe(false);
    expect(isValidPassword("12345678")).toBe(true);
    expect(isValidPassword("corta")).toBe(false);
    expect(isValidTimeZone("Europe/Madrid")).toBe(true);
    expect(isValidTimeZone("Zona/Inventada")).toBe(false);
  });
});
