import Link from "next/link";
import type { ReactNode } from "react";

export function AuthShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-graphite px-4 py-10">
      <div className="w-full max-w-md">
        <Link href="/login" className="display mb-8 block text-center text-4xl uppercase tracking-widest text-amber">
          Focus<span className="text-ink"> Timer</span>
        </Link>
        <section className="rounded-2xl border border-surface-2 bg-surface p-6 shadow-2xl sm:p-8">
          <h1 className="text-3xl uppercase">{title}</h1>
          <p className="mt-2 text-sm text-muted">{description}</p>
          <div className="mt-6">{children}</div>
        </section>
      </div>
    </main>
  );
}
