import type { Metadata } from "next";

import { SellerProductEditor } from "../seller-product-editor";

export const metadata: Metadata = { title: "Məhsulun redaktəsi" };

export default async function SellerProductEditorPage({ params }: PageProps<"/admin/seller/products/[id]">) {
  const { id } = await params;
  return <SellerProductEditor id={id} />;
}
