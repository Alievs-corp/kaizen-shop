import type { Metadata } from "next";

import { NewsEditor } from "../news-editor";

export const metadata: Metadata = { title: "Xəbərin redaktəsi" };

export default async function EditNewsPage({ params }: PageProps<"/admin/news/[id]">) {
  const { id } = await params;
  return <NewsEditor id={id} />;
}
