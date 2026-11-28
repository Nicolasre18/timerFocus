"use client";

import { useActionState } from "react";
import Link from "next/link";

import {
  forgotPasswordAction,
  loginAction,
  registerAction,
  updatePasswordAction,
  type AuthState,
} from "@/app/actions/auth";

const initialState: AuthState = {};
const inputClass =
  "w-full rounded-lg border border-surface-2 bg-graphite px-3 py-2.5 text-ink placeholder:text-muted/60";
const buttonClass =
  "w-full rounded-lg bg-amber px-4 py-2.5 font-semibold uppercase tracking-wide text-graphite transition hover:bg-copper hover:text-ink disabled:opacity-50";

function Feedback({ state }: { state: AuthState }) {
  return (
    <>
      {state.error && (
        <p role="alert" className="mt-4 rounded-lg border border-alert/50 bg-alert/10 p-3 text-sm text-ink">
          {state.error}
        </p>
      )}
      {state.message && (
        <p role="status" className="mt-4 rounded-lg border border-teal/50 bg-teal/10 p-3 text-sm text-ink">
          {state.message}
        </p>
      )}
    </>
  );
}

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initialState);
  return (
    <form action={action} className="space-y-4">
      <label className="block text-sm text-muted">
        Correo electrónico
        <input name="email" type="email" required autoComplete="email" className={`${inputClass} mt-1`} />
      </label>
      <label className="block text-sm text-muted">
        Contraseña
        <input name="password" type="password" required autoComplete="current-password" className={`${inputClass} mt-1`} />
      </label>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
      <div className="flex justify-between text-xs text-muted">
        <Link href="/register" className="hover:text-amber">Crear cuenta</Link>
        <Link href="/forgot-password" className="hover:text-amber">Olvidé mi contraseña</Link>
      </div>
      <Feedback state={state} />
    </form>
  );
}

export function RegisterForm() {
  const [state, action, pending] = useActionState(registerAction, initialState);
  return (
    <form action={action} className="space-y-4">
      <label className="block text-sm text-muted">
        Correo electrónico
        <input name="email" type="email" required autoComplete="email" className={`${inputClass} mt-1`} />
      </label>
      <label className="block text-sm text-muted">
        Contraseña (mínimo 8 caracteres)
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={`${inputClass} mt-1`} />
      </label>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Creando cuenta…" : "Registrarme"}
      </button>
      <Link href="/login" className="block text-center text-xs text-muted hover:text-amber">Ya tengo cuenta</Link>
      <Feedback state={state} />
    </form>
  );
}

export function ForgotPasswordForm() {
  const [state, action, pending] = useActionState(forgotPasswordAction, initialState);
  return (
    <form action={action} className="space-y-4">
      <label className="block text-sm text-muted">
        Correo electrónico
        <input name="email" type="email" required autoComplete="email" className={`${inputClass} mt-1`} />
      </label>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Enviando…" : "Enviar enlace"}
      </button>
      <Link href="/login" className="block text-center text-xs text-muted hover:text-amber">Volver a entrar</Link>
      <Feedback state={state} />
    </form>
  );
}

export function UpdatePasswordForm() {
  const [state, action, pending] = useActionState(updatePasswordAction, initialState);
  return (
    <form action={action} className="space-y-4">
      <label className="block text-sm text-muted">
        Nueva contraseña (mínimo 8 caracteres)
        <input name="password" type="password" required minLength={8} autoComplete="new-password" className={`${inputClass} mt-1`} />
      </label>
      <button type="submit" disabled={pending} className={buttonClass}>
        {pending ? "Guardando…" : "Guardar contraseña"}
      </button>
      <Feedback state={state} />
    </form>
  );
}
