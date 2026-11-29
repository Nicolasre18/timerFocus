import type { ReactNode } from "react";
import { connection } from "next/server";

import { AppNav } from "@/components/AppNav";
import { getActiveSession, requireUser } from "@/lib/data";

export default async function AppLayout({ children }: { children: ReactNode }) {
  await connection();
  const userId = await requireUser();
  const activeSession = await getActiveSession(userId);
  return (
    <div className="min-h-screen bg-graphite">
      <AppNav activeSession={activeSession} />
      {children}
    </div>
  );
}
