import type { Metadata } from "next";

import { getSessionUser } from "@/lib/session";

import { StaffView } from "./staff-view";

export const metadata: Metadata = { title: "Əməkdaşlar" };

export default async function StaffPage() {
  const user = await getSessionUser();
  return <StaffView ownId={user?.id ?? null} />;
}
