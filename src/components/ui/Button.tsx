import type { ButtonHTMLAttributes } from "react";

type Variant = "primary" | "secondary" | "danger" | "ghost";

const variants: Record<Variant, string> = {
  primary:
    "rounded-lg bg-amber px-5 py-2.5 font-semibold uppercase tracking-wide text-graphite hover:bg-copper hover:text-ink disabled:opacity-50",
  secondary:
    "rounded-lg border border-surface-2 px-5 py-2.5 text-ink hover:border-amber hover:text-amber disabled:opacity-50",
  danger:
    "rounded-lg border border-alert px-4 py-2 text-sm text-alert hover:bg-alert/10 disabled:opacity-50",
  ghost:
    "rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-ink disabled:opacity-50",
};

export function Button({
  variant = "primary",
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={`${variants[variant]} ${className}`.trim()} {...props} />;
}
