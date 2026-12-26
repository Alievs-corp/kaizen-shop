"use client";

import { TaskSquare } from "iconsax-reactjs";

import { RecordEditor } from "@/components/admin/record-form";
import { useGetQuestsQuery } from "@/lib/admin/api/quests";

import { QuestForm } from "./quest-form";

export function QuestEditor({ id, canManage }: { id?: string; canManage: boolean }) {
  const query = useGetQuestsQuery(undefined, { refetchOnMountOrArgChange: true });
  return (
    <RecordEditor id={id} query={query} icon={TaskSquare} missing="Tapşırıq tapılmadı" listPath="/admin/quests">
      {(quest, onRemoved) => (
        <QuestForm key={quest?.id ?? "new"} quest={quest} canManage={canManage} onRemoved={onRemoved} />
      )}
    </RecordEditor>
  );
}
