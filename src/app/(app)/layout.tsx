import type { ReactNode } from "react";
import { connection } from "next/server";

import { AppNav } from "@/components/AppNav";
import { getActiveSession, getRequestTime, requireUser } from "@/lib/data";

export default async function AppLayout({ children }: { children: ReactNode }) {
  await connection();
  const userId = await requireUser();
  const activeSession = await getActiveSession(userId);
  return (
    <div className="app-shell min-h-screen bg-graphite">
      <AppNav activeSession={activeSession} renderedAt={getRequestTime()} />
      {children}
    </div>
  );
}
