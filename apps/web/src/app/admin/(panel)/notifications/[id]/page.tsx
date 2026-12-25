import type { Metadata } from "next";

import { BroadcastEditor } from "../broadcast-editor";

export const metadata: Metadata = { title: "Bildiriş" };

export default async function BroadcastPage({ params }: PageProps<"/admin/notifications/[id]">) {
  const { id } = await params;
  return <BroadcastEditor key={id} id={id} />;
}
