import type { Metadata } from "next";

import { FaqView } from "./faq-view";

export const metadata: Metadata = { title: "Tez-tez verilən suallar" };

export default function FaqPage() {
  return <FaqView />;
}
