import type { Metadata } from "next";

import { ProductsView } from "./products-view";

export const metadata: Metadata = { title: "Məhsullar" };

export default function ProductsPage() {
  return <ProductsView />;
}
