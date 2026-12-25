import type { Metadata } from "next";

import { getSessionUser } from "@/lib/session";

import { SettingsView } from "./settings-view";

export const metadata: Metadata = { title: "Parametrlər" };

export default async function SettingsPage() {
  const user = await getSessionUser();
  return <SettingsView editable={user?.role === "ADMIN"} />;
}
