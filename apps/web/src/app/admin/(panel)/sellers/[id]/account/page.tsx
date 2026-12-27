import type { Metadata } from "next";

import { SellerAccountView } from "./seller-account-view";

export const metadata: Metadata = { title: "Satıcı ilə hesablaşma" };

export default async function SellerAccountPage({ params }: PageProps<"/admin/sellers/[id]/account">) {
  const { id } = await params;
  return <SellerAccountView id={id} />;
}
