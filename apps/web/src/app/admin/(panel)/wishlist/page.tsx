import type { Metadata } from "next";

import { RequestsView } from "./requests-view";

export const metadata: Metadata = { title: "İstək siyahısı" };

export default function WishlistPage() {
  return <RequestsView />;
}
