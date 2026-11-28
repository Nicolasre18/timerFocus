import { AuthShell } from "@/components/auth/AuthShell";
import { LoginForm } from "@/components/auth/AuthFields";

export const instant = false;

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  return (
    <AuthShell
      title="Entrar"
      description="Continúa tu sesión de enfoque desde cualquier dispositivo."
    >
      {error && (
        <p role="alert" className="mb-4 rounded-lg border border-alert/50 bg-alert/10 p-3 text-sm">
          No se pudo confirmar la sesión. Vuelve a intentarlo.
        </p>
      )}
      <LoginForm />
    </AuthShell>
  );
}
