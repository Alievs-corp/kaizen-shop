"use client";

import { Lock1 } from "iconsax-reactjs";
import Link from "next/link";
import { redirect, usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { canOpen } from "@/lib/admin/access";
import { adminHome, homeFor, isSellerPath } from "@/lib/admin/auth";
import type { User } from "@/lib/api/types";

import { EmptyState } from "./states";

function reasonFor({ role }: User, pathname: string): string {
  if (role === "SELLER") return "Bu səhifə Kaizen komandası üçündür. Siz öz məhsul və sifarişlərinizi idarə edə bilərsiniz.";
  if (isSellerPath(pathname)) return "Bu səhifəni yalnız satıcı hesabı ilə açmaq olar.";
  return "İcazəni administrator «Əməkdaşlar» bölməsində verə bilər.";
}

export function SectionGate({ user, children }: { user: User; children: ReactNode }) {
  const pathname = usePathname();
  if (canOpen(user, pathname)) return children;
  const home = homeFor(user.role);
  if (pathname === adminHome) redirect(home);
  return (
    <EmptyState
      icon={Lock1}
      title="Bu bölmə üçün icazəniz yoxdur"
      action={
        <Button asChild variant="outline">
          <Link href={home}>{user.role === "SELLER" ? "Məhsullarıma qayıt" : "İdarə panelinə qayıt"}</Link>
        </Button>
      }
    >
      {reasonFor(user, pathname)}
    </EmptyState>
  );
}
