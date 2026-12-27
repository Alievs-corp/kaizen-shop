import type { Metadata } from "next";

import { OrderDetailView } from "../order-detail-view";

export const metadata: Metadata = { title: "Sifariş" };

export default async function OrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  return <OrderDetailView id={id} />;
}
