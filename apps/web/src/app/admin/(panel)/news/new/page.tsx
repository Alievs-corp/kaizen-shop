import type { Metadata } from "next";

import { NewsEditor } from "../news-editor";

export const metadata: Metadata = { title: "Yeni xəbər" };

export default function NewNewsPage() {
  return <NewsEditor />;
}
