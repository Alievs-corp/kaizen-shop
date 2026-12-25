import type { Metadata } from "next";

import { BroadcastsView } from "./broadcasts-view";

export const metadata: Metadata = { title: "Bildirişlər" };

export default function NotificationsPage() {
  return <BroadcastsView />;
}
