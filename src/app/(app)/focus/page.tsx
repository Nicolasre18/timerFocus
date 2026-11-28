import { FocusView } from "@/components/focus/FocusView";
import { getFocusData } from "@/lib/data";

export const instant = false;

export default async function FocusPage() {
  const { userId, settings, sessions, distractions, activeSession } = await getFocusData();
  return (
    <FocusView
      userId={userId}
      settings={settings}
      sessions={sessions}
      distractions={distractions}
      activeSession={activeSession}
    />
  );
}
