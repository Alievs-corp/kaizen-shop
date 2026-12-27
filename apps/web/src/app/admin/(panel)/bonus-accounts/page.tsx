import type { Metadata } from "next";

import { AccountsView } from "./accounts-view";

export const metadata: Metadata = { title: "Bonus hesabları" };

export default function BonusAccountsPage() {
  return <AccountsView />;
}
