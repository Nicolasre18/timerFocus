import type { ReactNode } from "react";

import { AppNav } from "@/components/AppNav";
import { requireUser } from "@/lib/data";

export default async function AppLayout({ children }: { children: ReactNode }) {
  await requireUser();
  return (
    <div className="min-h-screen bg-graphite">
      <AppNav />
      {children}
    </div>
  );
}
