import type { Metadata } from "next";

import { StaffEditor } from "../staff-editor";

export const metadata: Metadata = { title: "Əməkdaşın redaktəsi" };

export default async function EditStaffPage({ params }: PageProps<"/admin/staff/[id]">) {
  const { id } = await params;
  return <StaffEditor id={id} />;
}
