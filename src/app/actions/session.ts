"use server";

import { revalidatePath } from "next/cache";

import { normalizeLabel, parseMinutes, isValidTimeZone } from "@/lib/domain/validation";
import type { SessionKind } from "@/lib/domain/session";
import { createClient } from "@/lib/supabase/server";

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

const now = () => new Date().toISOString();
const fail = (error: string): ActionResult<never> => ({ ok: false, error });

function refreshFocus() {
  revalidatePath("/focus");
  revalidatePath("/dashboard");
}

export async function settleExpiredAction(): Promise<ActionResult<number>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("focus_settle_expired", { p_now: now() });
  if (error) return fail(error.message);
  refreshFocus();
  return { ok: true, data: data?.length ?? 0 };
}

export async function startSessionAction(kind: SessionKind): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: settings } = await supabase
    .from("focus_settings")
    .select("focus_minutes, break_minutes")
    .maybeSingle();

  const minutes = kind === "focus" ? (settings?.focus_minutes ?? 25) : (settings?.break_minutes ?? 5);
  const { data, error } = await supabase.rpc("focus_start_session", {
    p_kind: kind,
    p_planned_seconds: minutes * 60,
    p_now: now(),
  });

  if (error) return fail(error.message);
  if (!data) return fail("Ya hay una sesión en curso.");
  refreshFocus();
  return { ok: true, data: null };
}

export async function pauseSessionAction(): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("focus_pause_session", { p_now: now() });
  if (error) return fail(error.message);
  refreshFocus();
  return { ok: true, data: null };
}

export async function resumeSessionAction(): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("focus_resume_session", { p_now: now() });
  if (error) return fail(error.message);
  refreshFocus();
  return { ok: true, data: null };
}

export async function stopSessionAction(): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("focus_stop_session", { p_now: now() });
  if (error) return fail(error.message);
  refreshFocus();
  return { ok: true, data: null };
}

export async function completeSessionAction(): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("focus_complete_session", { p_now: now() });
  if (error) return fail(error.message);
  refreshFocus();
  return { ok: true, data: null };
}

export async function logDistractionAction(label: string): Promise<ActionResult> {
  const normalized = normalizeLabel(label);
  if (!normalized) return fail("Escribe una etiqueta de hasta 80 caracteres.");

  const supabase = await createClient();
  const { error } = await supabase.rpc("focus_log_distraction", {
    p_label: normalized,
    p_now: now(),
  });
  if (error) return fail("Solo puedes registrar distracciones durante un enfoque activo.");
  refreshFocus();
  return { ok: true, data: null };
}

export type SettingsState = { error?: string; message?: string };

export async function saveSettingsAction(
  _state: SettingsState,
  formData: FormData,
): Promise<SettingsState> {
  const focusMinutes = parseMinutes(formData.get("focusMinutes"), 240);
  const breakMinutes = parseMinutes(formData.get("breakMinutes"), 120);
  const timezone = String(formData.get("timezone") ?? "");

  if (focusMinutes === null || breakMinutes === null) {
    return { error: "Enfoque: 1-240 minutos. Descanso: 1-120 minutos." };
  }
  if (!isValidTimeZone(timezone)) return { error: "Selecciona una zona horaria válida." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("focus_save_settings", {
    p_focus_minutes: focusMinutes,
    p_break_minutes: breakMinutes,
    p_sound_enabled: formData.get("soundEnabled") === "on",
    p_auto_start_break: formData.get("autoStartBreak") === "on",
    p_timezone: timezone,
  });

  if (error) return { error: "No se pudieron guardar los ajustes." };
  refreshFocus();
  return { message: "Ajustes guardados." };
}

export async function deleteHistoryAction(): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("focus_delete_history");
  if (error) return fail(error.message);
  refreshFocus();
  return { ok: true, data: null };
}
