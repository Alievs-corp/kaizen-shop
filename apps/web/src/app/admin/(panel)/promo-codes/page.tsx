import type { Metadata } from "next";

import { PromoCodesView } from "./promo-codes-view";

export const metadata: Metadata = { title: "Promo kodlar" };

export default function PromoCodesPage() {
  return <PromoCodesView />;
}
