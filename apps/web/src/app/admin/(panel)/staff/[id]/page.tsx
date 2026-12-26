import type { Metadata } from "next";

import { getSessionUser } from "@/lib/session";

import { StaffEditor } from "../staff-editor";

export const metadata: Metadata = { title: "Əməkdaşın redaktəsi" };

export default async function EditStaffPage({ params }: PageProps<"/admin/staff/[id]">) {
  const [{ id }, user] = await Promise.all([params, getSessionUser()]);
  return <StaffEditor id={id} own={user?.id === id} />;
}
