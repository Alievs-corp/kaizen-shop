import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ModulePlaceholder } from "@/components/admin/module-placeholder";
import { findPendingModule } from "@/lib/admin/modules";

export async function generateMetadata({ params }: PageProps<"/admin/[...section]">): Promise<Metadata> {
  const { section } = await params;
  return { title: findPendingModule(section)?.title ?? "Tapılmadı" };
}

export default async function SectionPage({ params }: PageProps<"/admin/[...section]">) {
  const { section } = await params;
  const pending = findPendingModule(section);
  if (!pending) notFound();
  return <ModulePlaceholder pending={pending} />;
}
