import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/admin-shell";
import { SessionRestore } from "@/components/admin/session-restore";
import { adminLogin, canEnterPanel } from "@/lib/admin/auth";
import { sidebarCookie } from "@/lib/admin/sidebar";
import { getSessionUser, readTokens } from "@/lib/session";

export default async function PanelLayout({ children }: LayoutProps<"/admin">) {
  const user = await getSessionUser();
  if (!user) {
    const { refreshToken } = await readTokens();
    if (!refreshToken) redirect(adminLogin);
    return <SessionRestore />;
  }
  if (!canEnterPanel(user.role)) redirect(adminLogin);

  const cookieStore = await cookies();
  const defaultOpen = cookieStore.get(sidebarCookie)?.value !== "false";

  return (
    <AdminShell user={user} defaultOpen={defaultOpen}>
      {children}
    </AdminShell>
  );
}
