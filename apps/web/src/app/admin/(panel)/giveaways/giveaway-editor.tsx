"use client";

import { Gift } from "iconsax-reactjs";

import { RecordEditor } from "@/components/admin/record-form";
import { useGetGiveawaysQuery } from "@/lib/admin/api/activity";

import { GiveawayForm } from "./giveaway-form";

export function GiveawayEditor({ id }: { id?: string }) {
  const query = useGetGiveawaysQuery(undefined, { refetchOnMountOrArgChange: true });
  return (
    <RecordEditor id={id} query={query} icon={Gift} missing="Çəkiliş tapılmadı" listPath="/admin/giveaways">
      {(giveaway, onRemoved) => <GiveawayForm key={giveaway?.id ?? "new"} giveaway={giveaway} onRemoved={onRemoved} />}
    </RecordEditor>
  );
}
