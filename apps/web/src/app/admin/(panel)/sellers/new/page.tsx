import type { Metadata } from "next";

import { SellerCreateForm } from "../seller-forms";

export const metadata: Metadata = { title: "Yeni satıcı" };

export default function SellerCreateFormPage() {
  return <SellerCreateForm />;
}
