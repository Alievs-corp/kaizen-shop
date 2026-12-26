import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { getSessionUser } from "@/lib/session";

import { QuestEditor } from "../quest-editor";

export const metadata: Metadata = { title: "Yeni tapşırıq" };

export default async function NewQuestPage() {
  const user = await getSessionUser();
  if (user?.role === "STAFF") redirect("/admin/quests");
  return <QuestEditor canManage />;
}
