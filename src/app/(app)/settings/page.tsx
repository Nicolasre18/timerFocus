import { connection } from "next/server";

import { SettingsForm } from "@/components/settings/SettingsForm";
import { getCurrentSettings } from "@/lib/data";

export const instant = false;

export default async function SettingsPage() {
  await connection();
  const settings = await getCurrentSettings();
  const timezones = Intl.supportedValuesOf("timeZone");
  return <SettingsForm settings={settings} timezones={timezones} />;
}
