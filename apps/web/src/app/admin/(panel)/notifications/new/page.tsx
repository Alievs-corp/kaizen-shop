import type { Metadata } from "next";

import { BroadcastForm } from "../broadcast-form";

export const metadata: Metadata = { title: "Yeni bildiriş" };

export default function NewBroadcastPage() {
  return <BroadcastForm broadcast={null} />;
}
