import type { Metadata } from "next";

import { CategoryEditor } from "../category-editor";

export const metadata: Metadata = { title: "Kateqoriyanın redaktəsi" };

export default async function EditCategoryPage({ params }: PageProps<"/admin/categories/[id]">) {
  const { id } = await params;
  return <CategoryEditor id={id} />;
}
