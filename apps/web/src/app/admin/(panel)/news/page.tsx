import type { Metadata } from "next";

import { NewsView } from "./news-view";

export const metadata: Metadata = { title: "Xəbərlər" };

export default function NewsPage() {
  return <NewsView />;
}
