"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";

import { deleteHistoryAction, saveSettingsAction, type SettingsState } from "@/app/actions/session";
import type { FocusSettings } from "@/lib/database.types";

const inputClass =
  "w-full rounded-lg border border-surface-2 bg-graphite px-3 py-2.5 text-ink";
const initialState: SettingsState = {};

export function SettingsForm({
  settings,
  timezones,
}: {
  settings: FocusSettings;
  timezones: string[];
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(saveSettingsAction, initialState);
  const [confirming, setConfirming] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const deleteHistory = async () => {
    setDeleting(true);
    setHistoryError(null);
    const result = await deleteHistoryAction();
    setDeleting(false);
    setConfirming(false);
    if (!result.ok) setHistoryError(result.error);
    else router.refresh();
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
      <header>
        <p className="text-xs uppercase tracking-[0.3em] text-muted">Preferencias</p>
        <h1 className="text-4xl uppercase">Ajustes</h1>
      </header>

      <form action={action} className="space-y-6 rounded-2xl border border-surface-2 bg-surface p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm text-muted">
            Enfoque (1-240 minutos)
            <input name="focusMinutes" type="number" min={1} max={240} defaultValue={settings.focus_minutes} className={`${inputClass} mt-1`} required />
          </label>
          <label className="block text-sm text-muted">
            Descanso (1-120 minutos)
            <input name="breakMinutes" type="number" min={1} max={120} defaultValue={settings.break_minutes} className={`${inputClass} mt-1`} required />
          </label>
        </div>

        <label className="block text-sm text-muted">
          Zona horaria
          <select name="timezone" defaultValue={settings.timezone} className={`${inputClass} mt-1`}>
            {timezones.includes(settings.timezone) && <option value={settings.timezone}>{settings.timezone}</option>}
            {timezones.map((timezone) => (
              <option key={timezone} value={timezone}>{timezone}</option>
            ))}
          </select>
        </label>

        <div className="space-y-3">
          <label className="flex items-center gap-3 text-sm">
            <input name="soundEnabled" type="checkbox" defaultChecked={settings.sound_enabled} className="h-4 w-4 accent-[#E3A33C]" />
            Aviso sonoro al terminar un bloque
          </label>
          <label className="flex items-center gap-3 text-sm">
            <input name="autoStartBreak" type="checkbox" defaultChecked={settings.auto_start_break} className="h-4 w-4 accent-[#E3A33C]" />
            Iniciar el descanso automáticamente
          </label>
        </div>

        <button type="submit" disabled={pending} className="rounded-lg bg-amber px-5 py-2.5 font-semibold uppercase tracking-wide text-graphite hover:bg-copper hover:text-ink disabled:opacity-50">
          {pending ? "Guardando…" : "Guardar ajustes"}
        </button>

        {state.error && <p role="alert" className="text-sm text-alert">{state.error}</p>}
        {state.message && <p role="status" className="text-sm text-teal">{state.message}</p>}
      </form>

      <section className="rounded-2xl border border-alert/40 bg-surface p-6">
        <h2 className="text-2xl uppercase">Historial</h2>
        <p className="mt-1 text-sm text-muted">Borra todas tus sesiones y distracciones. No elimina tu cuenta ni tus ajustes.</p>
        {!confirming ? (
          <button type="button" onClick={() => setConfirming(true)} className="mt-4 rounded-lg border border-alert px-4 py-2 text-sm text-alert hover:bg-alert/10">
            Borrar historial
          </button>
        ) : (
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" disabled={deleting} onClick={() => void deleteHistory()} className="rounded-lg bg-alert px-4 py-2 text-sm text-ink disabled:opacity-50">
              Confirmar borrado
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="rounded-lg border border-surface-2 px-4 py-2 text-sm">
              Cancelar
            </button>
          </div>
        )}
        {historyError && <p role="alert" className="mt-3 text-sm text-alert">{historyError}</p>}
      </section>
    </div>
  );
}
