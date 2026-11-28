import { AuthShell } from "@/components/auth/AuthShell";
import { RegisterForm } from "@/components/auth/AuthFields";

export default function RegisterPage() {
  return (
    <AuthShell
      title="Crear cuenta"
      description="Registro abierto con correo y contraseña. Confirmaremos tu correo."
    >
      <RegisterForm />
    </AuthShell>
  );
}
