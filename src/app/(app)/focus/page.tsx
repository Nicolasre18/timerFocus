import { connection } from "next/server";

import { FocusView } from "@/components/focus/FocusView";
import { getFocusData } from "@/lib/data";

export const instant = false;

export default async function FocusPage() {
  await connection();
  const { userId, settings, sessions, distractions, activeSession, tags } = await getFocusData();
  return (
    <FocusView
      userId={userId}
      settings={settings}
      sessions={sessions}
      distractions={distractions}
      activeSession={activeSession}
      tags={tags}
    />
  );
}
