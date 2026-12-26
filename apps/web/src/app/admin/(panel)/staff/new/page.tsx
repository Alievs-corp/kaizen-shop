import type { Metadata } from "next";

import { StaffForm } from "../staff-form";

export const metadata: Metadata = { title: "Yeni əməkdaş" };

export default function NewStaffPage() {
  return <StaffForm member={null} own={false} />;
}
