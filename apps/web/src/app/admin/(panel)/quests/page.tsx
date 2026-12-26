import type { Metadata } from "next";

import { getSessionUser } from "@/lib/session";

import { QuestsView } from "./quests-view";

export const metadata: Metadata = { title: "Bonus tapşırıqları" };

export default async function QuestsPage() {
  const user = await getSessionUser();
  return <QuestsView canManage={user?.role === "ADMIN"} />;
}
