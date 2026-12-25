import type { Metadata } from "next";

import { GiveawaysView } from "./giveaways-view";

export const metadata: Metadata = { title: "Çəkilişlər" };

export default function GiveawaysPage() {
  return <GiveawaysView />;
}
