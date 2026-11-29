"use client";

import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";

import { deleteHistoryAction, saveSettingsAction, type SettingsState } from "@/app/actions/session";
import { Button } from "@/components/ui/Button";
import { Panel } from "@/components/ui/Panel";
import type { FocusSettings } from "@/lib/database.types";
import { playSound } from "@/lib/notifications";

const inputClass = "w-full rounded-lg border border-surface-2 bg-graphite px-3 py-2.5 text-ink";
const initialState: SettingsState = {};

export function SettingsForm({ settings, timezones }: { settings: FocusSettings; timezones: string[] }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(saveSettingsAction, initialState);
  const [confirming, setConfirming] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [soundName, setSoundName] = useState(settings.sound_name || "bell");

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

      <Panel>
        <form action={action} className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm text-muted">Enfoque (1-240 minutos)
              <input name="focusMinutes" type="number" min={1} max={240} defaultValue={settings.focus_minutes} className={`${inputClass} mt-1`} required />
            </label>
            <label className="block text-sm text-muted">Descanso (1-120 minutos)
              <input name="breakMinutes" type="number" min={1} max={120} defaultValue={settings.break_minutes} className={`${inputClass} mt-1`} required />
            </label>
            <label className="block text-sm text-muted">Descanso largo (1-60 minutos)
              <input name="longBreakMinutes" type="number" min={1} max={60} defaultValue={settings.long_break_minutes} className={`${inputClass} mt-1`} required />
            </label>
            <label className="block text-sm text-muted">Ciclos antes de descanso largo (1-12)
              <input name="cyclesBeforeLongBreak" type="number" min={1} max={12} defaultValue={settings.cycles_before_long_break} className={`${inputClass} mt-1`} required />
            </label>
            <label className="block text-sm text-muted">Meta diaria de enfoque (1-1440 minutos)
              <input name="dailyGoalMinutes" type="number" min={1} max={1440} defaultValue={settings.daily_goal_minutes} className={`${inputClass} mt-1`} required />
            </label>
            <label className="block text-sm text-muted">Sonido
              <div className="mt-1 flex gap-2">
                <select name="soundName" value={soundName} onChange={(e) => setSoundName(e.target.value)} className={inputClass}>
                  <option value="bell">Campana</option>
                  <option value="chime">Carillón</option>
                  <option value="pulse">Pulso</option>
                </select>
                <Button variant="secondary" onClick={() => playSound(soundName)}>Escuchar</Button>
              </div>
            </label>
          </div>

          <label className="block text-sm text-muted">Zona horaria
            <select name="timezone" defaultValue={settings.timezone} className={`${inputClass} mt-1`}>
              {timezones.includes(settings.timezone) && <option value={settings.timezone}>{settings.timezone}</option>}
              {timezones.map((timezone) => <option key={timezone} value={timezone}>{timezone}</option>)}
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

          <Button type="submit" disabled={pending}>{pending ? "Guardando…" : "Guardar ajustes"}</Button>
          {state.error && <p role="alert" className="text-sm text-alert">{state.error}</p>}
          {state.message && <p role="status" className="text-sm text-teal">{state.message}</p>}
        </form>
      </Panel>

      <Panel className="border-alert/40">
        <h2 className="text-2xl uppercase">Historial</h2>
        <p className="mt-1 text-sm text-muted">Borra todas tus sesiones y distracciones. No elimina tu cuenta ni tus ajustes.</p>
        {!confirming ? (
          <Button variant="danger" className="mt-4" onClick={() => setConfirming(true)}>Borrar historial</Button>
        ) : (
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" disabled={deleting} onClick={() => void deleteHistory()} className="rounded-lg bg-alert px-4 py-2 text-sm text-ink disabled:opacity-50">Confirmar borrado</button>
            <Button variant="secondary" onClick={() => setConfirming(false)}>Cancelar</Button>
          </div>
        )}
        {historyError && <p role="alert" className="mt-3 text-sm text-alert">{historyError}</p>}
      </Panel>
    </div>
  );
}
