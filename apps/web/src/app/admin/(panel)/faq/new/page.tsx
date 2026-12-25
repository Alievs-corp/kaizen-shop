import type { Metadata } from "next";

import { FaqEditor } from "../faq-editor";

export const metadata: Metadata = { title: "Yeni sual" };

export default function NewFaqPage() {
  return <FaqEditor />;
}
