import type { Metadata } from "next";

import { PageHeader } from "@/components/admin/page-header";

import { SellerMoney } from "../../sellers/seller-money";

export const metadata: Metadata = { title: "Hesablaşma" };

export default function SellerAccountPage() {
  return (
    <>
      <PageHeader title="Hesablaşma" description="Satışlarınız, Kaizen-in komissiyası və sizə köçürülən pul." />
      <SellerMoney sellerId={null} />
    </>
  );
}
