import type { Metadata } from "next";

import { BranchEditor } from "../branch-editor";

export const metadata: Metadata = { title: "Yeni filial" };

export default function NewBranchPage() {
  return <BranchEditor />;
}
