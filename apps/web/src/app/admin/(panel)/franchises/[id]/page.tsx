import type { Metadata } from "next";

import { FranchiseEditor } from "../franchise-editor";

export const metadata: Metadata = { title: "Anime kainatının redaktəsi" };

export default async function EditFranchisePage({ params }: PageProps<"/admin/franchises/[id]">) {
  const { id } = await params;
  return <FranchiseEditor id={id} />;
}
