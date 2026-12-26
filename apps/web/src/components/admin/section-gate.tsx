"use client";

import { Lock1 } from "iconsax-reactjs";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { canOpen } from "@/lib/admin/access";
import type { User } from "@/lib/api/types";

import { EmptyState } from "./states";

export function SectionGate({ user, children }: { user: User; children: ReactNode }) {
  if (canOpen(user, usePathname())) return children;
  return (
    <EmptyState
      icon={Lock1}
      title="Bu bölmə üçün icazəniz yoxdur"
      action={
        <Button asChild variant="outline">
          <Link href="/admin">İdarə panelinə qayıt</Link>
        </Button>
      }
    >
      İcazəni administrator «Əməkdaşlar» bölməsində verə bilər.
    </EmptyState>
  );
}
