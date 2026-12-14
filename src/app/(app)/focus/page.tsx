import { connection } from "next/server";

import { FocusView } from "@/components/focus/FocusView";
import { getRequestTime, getTimerData } from "@/lib/data";

export const instant = false;

export default async function FocusPage() {
  await connection();
  const data = await getTimerData();
  return <FocusView {...data} renderedAt={getRequestTime()} />;
}
