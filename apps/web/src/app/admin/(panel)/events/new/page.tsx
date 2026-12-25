import type { Metadata } from "next";

import { EventEditor } from "../event-editor";

export const metadata: Metadata = { title: "Yeni tədbir" };

export default function NewEventPage() {
  return <EventEditor />;
}
