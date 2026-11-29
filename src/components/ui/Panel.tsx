import type { HTMLAttributes } from "react";

export function Panel({ className = "", ...props }: HTMLAttributes<HTMLElement>) {
  return (
    <section
      className={`rounded-2xl border border-surface-2 bg-surface p-5 ${className}`.trim()}
      {...props}
    />
  );
}
