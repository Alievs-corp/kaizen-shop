import type { Metadata } from "next";

import { EventEditor } from "../event-editor";

export const metadata: Metadata = { title: "Tədbirin redaktəsi" };

export default async function EditEventPage({ params }: PageProps<"/admin/events/[id]">) {
  const { id } = await params;
  return <EventEditor id={id} />;
}
