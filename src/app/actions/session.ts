"use server";

import { revalidatePath } from "next/cache";

import { isValidTimeZone, normalizeLabel, parseIntRange, parseMinutes } from "@/lib/domain/validation";
import type { SessionKind } from "@/lib/domain/session";
import { createClient } from "@/lib/supabase/server";
import { defaultSettings, getCycleProgress } from "@/lib/data";

export type ActionResult<T = null> = { ok: true; data: T } | { ok: false; error: string };

const now = () => new Date().toISOString();
const fail = (error: string): ActionResult<never> => ({ ok: false, error });

function refreshFocus() {
  revalidatePath("/focus");
  revalidatePath("/dashboard");
  revalidatePath("/settings");
}

export async function settleExpiredAction(): Promise<ActionResult<number>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("focus_settle_expired", { p_now: now() });
  if (error) return fail(error.message);
  if (data?.length) refreshFocus();
  return { ok: true, data: data?.length ?? 0 };
}

export async function startSessionAction(kind: SessionKind, tagId?: string | null): Promise<ActionResult> {
  const supabase = await createClient();
  const { data: savedSettings, error: settingsError } = await supabase.from("focus_settings").select("*").maybeSingle();
  if (settingsError) return fail(settingsError.message);
  const settings = savedSettings ?? defaultSettings;
  let minutes = settings.focus_minutes;
  if (kind === "break") {
    try {
      const completedFocus = await getCycleProgress(supabase, settings);
      minutes = completedFocus >= settings.cycles_before_long_break ? settings.long_break_minutes : settings.break_minutes;
    } catch {
      return fail("No se pudo cargar el ciclo de enfoque. Inténtalo de nuevo.");
    }
  }

  const { data, error } = await supabase.rpc("focus_start_session", {
    p_kind: kind,
    p_planned_seconds: minutes * 60,
    p_tag_id: kind === "focus" ? tagId ?? null : null,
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

export async function saveSettingsAction(_state: SettingsState, formData: FormData): Promise<SettingsState> {
  const focusMinutes = parseMinutes(formData.get("focusMinutes"), 240);
  const breakMinutes = parseMinutes(formData.get("breakMinutes"), 120);
  const longBreakMinutes = parseMinutes(formData.get("longBreakMinutes"), 60);
  const cyclesBeforeLongBreak = parseIntRange(formData.get("cyclesBeforeLongBreak"), 1, 12);
  const dailyGoalMinutes = parseMinutes(formData.get("dailyGoalMinutes"), 1440);
  const timezone = String(formData.get("timezone") ?? "");
  const soundName = String(formData.get("soundName") ?? "bell").trim() || "bell";

  if (focusMinutes === null || breakMinutes === null || longBreakMinutes === null) {
    return { error: "Revisa las duraciones: enfoque 1-240, descanso 1-120, descanso largo 1-60." };
  }
  if (cyclesBeforeLongBreak === null) return { error: "Los ciclos antes del descanso largo deben estar entre 1 y 12." };
  if (dailyGoalMinutes === null) return { error: "La meta diaria debe estar entre 1 y 1440 minutos." };
  if (!isValidTimeZone(timezone)) return { error: "Selecciona una zona horaria válida." };
  if (soundName.length > 40) return { error: "Nombre de sonido inválido." };

  const supabase = await createClient();
  const { error } = await supabase.rpc("focus_save_settings", {
    p_focus_minutes: focusMinutes,
    p_break_minutes: breakMinutes,
    p_long_break_minutes: longBreakMinutes,
    p_cycles_before_long_break: cyclesBeforeLongBreak,
    p_daily_goal_minutes: dailyGoalMinutes,
    p_sound_enabled: formData.get("soundEnabled") === "on",
    p_sound_name: soundName,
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

export async function createTagAction(name: string): Promise<ActionResult<{ id: string; name: string }>> {
  const normalized = normalizeLabel(name);
  if (!normalized) return fail("Escribe una etiqueta de hasta 80 caracteres.");
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return fail("No autorizado.");
  const { data, error } = await supabase
    .from("focus_tags")
    .insert({ user_id: user.id, name: normalized })
    .select("id,name")
    .single();
  if (error) return fail("No se pudo crear la etiqueta.");
  refreshFocus();
  return { ok: true, data: data as { id: string; name: string } };
}

export async function deleteSessionAction(sessionId: string): Promise<ActionResult> {
  const supabase = await createClient();
  const { error } = await supabase.rpc("focus_delete_session", { p_session_id: sessionId });
  if (error) return fail("No se pudo eliminar la sesión.");
  refreshFocus();
  return { ok: true, data: null };
}
