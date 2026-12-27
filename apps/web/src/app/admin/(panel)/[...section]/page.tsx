import type { Metadata } from "next";
import { notFound } from "next/navigation";

export const metadata: Metadata = { title: "Tapılmadı" };

export default function UnknownSectionPage() {
  notFound();
}
