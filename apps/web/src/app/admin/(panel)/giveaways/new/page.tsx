import type { Metadata } from "next";

import { GiveawayEditor } from "../giveaway-editor";

export const metadata: Metadata = { title: "Yeni çəkiliş" };

export default function NewGiveawayPage() {
  return <GiveawayEditor />;
}
