import type { Metadata } from "next";

import { ProductEditor } from "../product-editor";

export const metadata: Metadata = { title: "Məhsulun redaktəsi" };

export default async function EditProductPage({ params }: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  return <ProductEditor id={id} />;
}
