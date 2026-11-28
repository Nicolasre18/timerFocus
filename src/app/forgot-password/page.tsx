import { AuthShell } from "@/components/auth/AuthShell";
import { ForgotPasswordForm } from "@/components/auth/AuthFields";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Recuperar acceso"
      description="Te enviaremos un enlace para elegir una contraseña nueva."
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
