import type { Metadata } from "next";

import { BranchEditor } from "../branch-editor";

export const metadata: Metadata = { title: "Filialın redaktəsi" };

export default async function EditBranchPage({ params }: PageProps<"/admin/branches/[id]">) {
  const { id } = await params;
  return <BranchEditor id={id} />;
}
