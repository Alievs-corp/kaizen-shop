import type { Metadata } from "next";

import { CommissionView } from "./commission-view";

export const metadata: Metadata = { title: "Komissiya" };

export default function CommissionPage() {
  return <CommissionView />;
}
