import type { Metadata } from "next";

import { SellerProductsView } from "./seller-products-view";

export const metadata: Metadata = { title: "Məhsullarım" };

export default function SellerProductsViewPage() {
  return <SellerProductsView />;
}
