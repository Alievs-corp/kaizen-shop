"use client";

import { Calendar } from "iconsax-reactjs";

import { RecordEditor } from "@/components/admin/record-form";
import { useGetEventsQuery } from "@/lib/admin/api/activity";

import { EventForm } from "./event-form";

export function EventEditor({ id }: { id?: string }) {
  const query = useGetEventsQuery(undefined, { refetchOnMountOrArgChange: true });
  return (
    <RecordEditor id={id} query={query} icon={Calendar} missing="Tədbir tapılmadı" listPath="/admin/events">
      {(event, onRemoved) => <EventForm key={event?.id ?? "new"} event={event} onRemoved={onRemoved} />}
    </RecordEditor>
  );
}
