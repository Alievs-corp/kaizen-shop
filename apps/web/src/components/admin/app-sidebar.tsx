"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { navigationFor } from "@/lib/admin/access";
import { homeFor } from "@/lib/admin/auth";
import { findNavItem, type NavItem } from "@/lib/admin/navigation";
import type { User } from "@/lib/api/types";

import { Brand } from "./brand";

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  const { setOpenMobile } = useSidebar();
  const Icon = item.icon;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton asChild isActive={active} tooltip={item.title}>
        <Link href={item.href} aria-current={active ? "page" : undefined} onClick={() => setOpenMobile(false)}>
          <Icon variant={active ? "Bold" : "Linear"} aria-hidden="true" />
          <span>{item.title}</span>
        </Link>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}

export function AppSidebar({ user }: { user: User }) {
  const activeHref = findNavItem(usePathname())?.item.href;
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar>
      <SidebarHeader>
        <Link
          href={homeFor(user.role)}
          aria-label="Kaizen Shop idarə paneli"
          onClick={() => setOpenMobile(false)}
          className="flex rounded-md p-1 outline-none group-data-[collapsible=icon]/sidebar:justify-center group-data-[collapsible=icon]/sidebar:p-0 focus-visible:ring-2 focus-visible:ring-sidebar-ring"
        >
          <Brand wordmarkClassName="group-data-[collapsible=icon]/sidebar:sr-only" />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        {navigationFor(user).map((group) => (
          <SidebarGroup key={group.label ?? "home"} label={group.label}>
            {group.items.map((item) => (
              <NavLink key={item.href} item={item} active={item.href === activeHref} />
            ))}
          </SidebarGroup>
        ))}
      </SidebarContent>
    </Sidebar>
  );
}
