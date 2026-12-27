import type { Metadata } from "next";

import { ProductsView } from "./products-view";

export const metadata: Metadata = { title: "Məhsullar" };

export default async function ProductsPage({ searchParams }: PageProps<"/admin/products">) {
  const { sellerId } = await searchParams;
  const seller = typeof sellerId === "string" ? sellerId : "";
  return <ProductsView key={seller} initialSeller={seller} />;
}
