import type { Metadata } from "next";

import { FranchiseEditor } from "../franchise-editor";

export const metadata: Metadata = { title: "Yeni anime kainatı" };

export default function NewFranchisePage() {
  return <FranchiseEditor />;
}
