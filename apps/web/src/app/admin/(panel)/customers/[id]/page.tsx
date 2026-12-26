import type { Metadata } from "next";

import { CustomerView } from "../customer-view";

export const metadata: Metadata = { title: "Müştəri" };

export default async function CustomerPage({ params }: PageProps<"/admin/customers/[id]">) {
  const { id } = await params;
  return <CustomerView id={id} />;
}
