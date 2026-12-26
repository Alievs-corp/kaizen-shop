import type { Metadata } from "next";

import { getSessionUser } from "@/lib/session";

import { DashboardView } from "./dashboard-view";

export const metadata: Metadata = { title: "İdarə paneli" };

export default async function DashboardPage() {
  return <DashboardView user={await getSessionUser()} />;
}
