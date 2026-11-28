import { AuthShell } from "@/components/auth/AuthShell";
import { UpdatePasswordForm } from "@/components/auth/AuthFields";

export default function UpdatePasswordPage() {
  return (
    <AuthShell
      title="Nueva contraseña"
      description="Elige una contraseña de al menos 8 caracteres."
    >
      <UpdatePasswordForm />
    </AuthShell>
  );
}
