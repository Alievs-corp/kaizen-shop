import type { Metadata } from "next";

import { CategoryEditor } from "../category-editor";

export const metadata: Metadata = { title: "Yeni kateqoriya" };

export default function NewCategoryPage() {
  return <CategoryEditor />;
}
