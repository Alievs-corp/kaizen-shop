import type { Metadata } from "next";

import { BoxesView } from "./boxes-view";

export const metadata: Metadata = { title: "Mystery Box" };

export default function MysteryBoxesPage() {
  return <BoxesView />;
}
