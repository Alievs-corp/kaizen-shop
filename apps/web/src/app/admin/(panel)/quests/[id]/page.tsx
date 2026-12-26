import type { Metadata } from "next";

import { getSessionUser } from "@/lib/session";

import { QuestEditor } from "../quest-editor";

export const metadata: Metadata = { title: "Tapşırıq" };

export default async function EditQuestPage({ params }: PageProps<"/admin/quests/[id]">) {
  const { id } = await params;
  const user = await getSessionUser();
  return <QuestEditor id={id} canManage={user?.role === "ADMIN"} />;
}
