import type { Metadata } from "next";

import { ConversationsView } from "./conversations-view";

export const metadata: Metadata = { title: "Yazışmalar" };

export default function SupportPage() {
  return <ConversationsView />;
}
