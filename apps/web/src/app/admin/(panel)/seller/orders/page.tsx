import type { Metadata } from "next";

import { SellerOrdersView } from "./seller-orders-view";

export const metadata: Metadata = { title: "Sifarişlərim" };

export default function SellerOrdersViewPage() {
  return <SellerOrdersView />;
}
