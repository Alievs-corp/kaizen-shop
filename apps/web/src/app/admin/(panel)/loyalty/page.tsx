import type { Metadata } from "next";

import { RulesView } from "./rules-view";

export const metadata: Metadata = { title: "Bonus qaydaları" };

export default function LoyaltyRulesPage() {
  return <RulesView />;
}
