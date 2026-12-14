"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";

import { logoutAction } from "@/app/actions/auth";
import { SessionPill } from "@/components/focus/SessionPill";
import type { Session } from "@/lib/domain/session";

const links = [
  { href: "/focus", label: "Temporizador" },
  { href: "/dashboard", label: "Panel" },
  { href: "/settings", label: "Ajustes" },
];

export function AppNav({ activeSession, renderedAt }: { activeSession: Session | null; renderedAt: number }) {
  const segment = useSelectedLayoutSegment();
  return (
    <header className="app-header border-b border-white/10 bg-graphite">
      <nav aria-label="Navegación principal" className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 sm:px-6">
        <Link href="/focus" className="display mr-auto text-2xl font-bold tracking-tight text-ink">
          <span className="text-amber">Focus</span> Timer
        </Link>
        {activeSession && segment !== "focus" && <SessionPill session={activeSession} renderedAt={renderedAt} />}
        <div className="order-last flex w-full flex-wrap items-center gap-1 sm:order-none sm:w-auto">
          {links.map((link) => {
            const active = link.href === `/${segment}`;
            return <Link key={link.href} href={link.href} aria-current={active ? "page" : undefined} className={`rounded-lg px-2.5 py-2 text-sm hover:bg-surface-2 hover:text-ink ${active ? "bg-surface-2 text-ink" : "text-muted"}`}>
              {link.label}
            </Link>;
          })}
        </div>
        <form action={logoutAction}>
          <button type="submit" className="rounded-lg px-2.5 py-2 text-sm text-muted hover:bg-surface-2 hover:text-ink">
            Cerrar sesión
          </button>
        </form>
      </nav>
    </header>
  );
}
