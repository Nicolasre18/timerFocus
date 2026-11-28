type AuthFailure = {
  status?: number;
  code?: string;
  message: string;
};

/** Convierte errores de Supabase Auth en mensajes accionables para la UI. */
export function registrationErrorMessage(error: AuthFailure): string {
  if (error.status === 429 || error.code === "over_email_send_rate_limit") {
    return "Supabase ha alcanzado el límite de correos. Espera unos minutos e inténtalo de nuevo; si ya tienes cuenta, entra directamente.";
  }
  if (
    error.code === "user_already_exists" ||
    /already registered|already exists/i.test(error.message)
  ) {
    return "Ya existe una cuenta con ese correo. Entra o recupera tu contraseña.";
  }
  return "No se pudo crear la cuenta. Revisa los datos e inténtalo de nuevo.";
}

export function loginErrorMessage(error: AuthFailure): string {
  if (error.code === "email_not_confirmed" || /not confirmed/i.test(error.message)) {
    return "Confirma tu correo antes de entrar. Revisa tu bandeja de entrada.";
  }
  if (error.status === 429) {
    return "Demasiados intentos. Espera unos minutos antes de volver a entrar.";
  }
  return "Credenciales incorrectas o cuenta sin confirmar.";
}
