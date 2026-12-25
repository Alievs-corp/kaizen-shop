import type { Metadata } from "next";

import { BoxEditor } from "../box-editor";

export const metadata: Metadata = { title: "Yeni Mystery Box" };

export default function NewMysteryBoxPage() {
  return <BoxEditor />;
}
