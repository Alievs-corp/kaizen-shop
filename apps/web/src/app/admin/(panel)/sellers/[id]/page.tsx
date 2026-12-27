import type { Metadata } from "next";

import { SellerEditor } from "../seller-forms";

export const metadata: Metadata = { title: "Satıcının redaktəsi" };

export default async function SellerEditorPage({ params }: PageProps<"/admin/sellers/[id]">) {
  const { id } = await params;
  return <SellerEditor id={id} />;
}
