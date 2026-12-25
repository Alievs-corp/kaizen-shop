import type { Metadata } from "next";

import { FranchisesView } from "./franchises-view";

export const metadata: Metadata = { title: "Anime kainatları" };

export default function FranchisesPage() {
  return <FranchisesView />;
}
