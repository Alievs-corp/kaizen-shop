"use client";

import { ArrowDown2, ExportSquare, LogoutCurve } from "iconsax-reactjs";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { adminLogin, roleLabels } from "@/lib/admin/auth";
import { contactOf, initials } from "@/lib/admin/format";
import { callSession } from "@/lib/admin/session-client";
import type { User } from "@/lib/api/types";

export function UserMenu({ user }: { user: User }) {
  const [pending, setPending] = useState(false);
  const name = user.name || contactOf(user);

  async function signOut() {
    setPending(true);
    const { ok } = await callSession<null>("/api/session", "DELETE");
    if (!ok) {
      setPending(false);
      toast.error("Çıxış alınmadı. Yenidən cəhd edin.");
      return;
    }
    window.location.assign(adminLogin);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="h-10 px-1.5" aria-label={`Hesab menyusu: ${name}`}>
          <span
            aria-hidden="true"
            className="flex size-8 items-center justify-center rounded-md border-2 border-ink bg-sun text-xs font-bold"
          >
            {initials(user.name, contactOf(user))}
          </span>
          <span className="max-w-40 truncate max-sm:hidden">{name}</span>
          <ArrowDown2 className="text-muted-foreground max-sm:hidden" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel>
          <span className="block truncate">{name}</span>
          <span className="block truncate text-xs font-medium text-muted-foreground">{contactOf(user)}</span>
          <span className="block text-xs font-medium text-muted-foreground">{roleLabels[user.role]}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <a href="/" target="_blank" rel="noreferrer">
            <ExportSquare />
            Sayta bax
          </a>
        </DropdownMenuItem>
        <DropdownMenuItem disabled={pending} onSelect={signOut}>
          <LogoutCurve />
          Çıxış
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
