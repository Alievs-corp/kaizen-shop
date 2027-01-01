import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Brand } from "@/components/admin/brand";
import { canEnterPanel, landingPath, safeNextPath } from "@/lib/admin/auth";
import { getSessionUser } from "@/lib/session";

import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Giriş" };

export default async function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { next } = await searchParams;
  const target = safeNextPath(typeof next === "string" ? next : null);
  const user = await getSessionUser();
  if (user && canEnterPanel(user.role)) redirect(landingPath(user.role, target));

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <div className="w-full max-w-sm overflow-hidden rounded-xl border-2 border-ink bg-card shadow-cel">
        <div className="border-b-4 border-sakura bg-night px-6 py-5 text-paper">
          <Brand />
        </div>
        <div className="flex flex-col gap-4 p-6">
          <h1 className="font-display text-3xl leading-none font-black italic">Admin panelə giriş</h1>
          <LoginForm next={target} signedInPhone={user?.phone ?? null} />
        </div>
      </div>
    </main>
  );
}
