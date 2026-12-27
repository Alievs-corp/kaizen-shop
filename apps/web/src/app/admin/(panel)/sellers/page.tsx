import type { Metadata } from "next";

import { SellersView } from "./sellers-view";

export const metadata: Metadata = { title: "Satıcılar" };

export default function SellersViewPage() {
  return <SellersView />;
}
