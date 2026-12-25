import type { Metadata } from "next";

import { BoxEditor } from "../box-editor";

export const metadata: Metadata = { title: "Mystery Box redaktəsi" };

export default async function EditMysteryBoxPage({ params }: PageProps<"/admin/mystery-box/[id]">) {
  const { id } = await params;
  return <BoxEditor id={id} />;
}
