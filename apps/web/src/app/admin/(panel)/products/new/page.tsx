import type { Metadata } from "next";

import { ProductEditor } from "../product-editor";

export const metadata: Metadata = { title: "Yeni məhsul" };

export default function NewProductPage() {
  return <ProductEditor />;
}
