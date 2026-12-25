import type { Metadata } from "next";

import { ConversationView } from "./conversation-view";

export const metadata: Metadata = { title: "Yazışma" };

export default async function ConversationPage({ params }: PageProps<"/admin/support/[id]">) {
  const { id } = await params;
  return <ConversationView key={id} id={id} />;
}
