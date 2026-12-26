import type { ReactNode } from "react";

import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import type { User } from "@/lib/api/types";

import { AdminHeader } from "./admin-header";
import { AppSidebar } from "./app-sidebar";
import { SectionGate } from "./section-gate";

export function AdminShell({
  user,
  defaultOpen,
  children,
}: {
  user: User;
  defaultOpen: boolean;
  children: ReactNode;
}) {
  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar user={user} />
      <SidebarInset>
        <AdminHeader user={user} />
        <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 p-4 md:p-6">
          <SectionGate user={user}>{children}</SectionGate>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
