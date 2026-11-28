import Link from "next/link";

import { logoutAction } from "@/app/actions/auth";

const links = [
  { href: "/focus", label: "Temporizador" },
  { href: "/dashboard", label: "Panel" },
  { href: "/settings", label: "Ajustes" },
];

export function AppNav() {
  return (
    <header className="border-b border-surface-2 bg-surface/80 backdrop-blur">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/focus" className="display text-2xl uppercase tracking-[0.2em] text-amber">
          Focus<span className="text-ink"> Timer</span>
        </Link>
        <div className="flex flex-wrap items-center gap-1 sm:gap-3">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-ink">
              {link.label}
            </Link>
          ))}
          <form action={logoutAction}>
            <button type="submit" className="rounded-lg border border-surface-2 px-3 py-2 text-sm text-muted hover:border-alert hover:text-ink">
              Cerrar sesión
            </button>
          </form>
        </div>
      </nav>
    </header>
  );
}
