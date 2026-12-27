import type { Metadata } from "next";

import { SellerProductEditor } from "../seller-product-editor";

export const metadata: Metadata = { title: "Yeni məhsul" };

export default function SellerProductEditorPage() {
  return <SellerProductEditor />;
}
