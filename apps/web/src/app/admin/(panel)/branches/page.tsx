import type { Metadata } from "next";

import { BranchesView } from "./branches-view";

export const metadata: Metadata = { title: "Filiallar" };

export default function BranchesPage() {
  return <BranchesView />;
}
