import type { Metadata } from "next";

import { FaqEditor } from "../faq-editor";

export const metadata: Metadata = { title: "Sualın redaktəsi" };

export default async function EditFaqPage({ params }: PageProps<"/admin/faq/[id]">) {
  const { id } = await params;
  return <FaqEditor id={id} />;
}
