"use client";

import { SidebarLeft } from "iconsax-reactjs";
import { Slot } from "radix-ui";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
} from "react";

import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useIsMobile } from "@/hooks/use-mobile";
import { sidebarCookie, sidebarCookieLifetime } from "@/lib/admin/sidebar";
import { cn } from "@/lib/utils";

type SidebarContextValue = {
  open: boolean;
  openMobile: boolean;
  isMobile: boolean;
  setOpenMobile: (open: boolean) => void;
  toggleSidebar: () => void;
};

const SidebarContext = createContext<SidebarContextValue | null>(null);

function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) throw new Error("useSidebar must be used within a SidebarProvider");
  return context;
}

function SidebarProvider({
  defaultOpen = true,
  className,
  style,
  ...props
}: ComponentProps<"div"> & { defaultOpen?: boolean }) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(defaultOpen);
  const [openMobile, setOpenMobile] = useState(false);

  const toggleSidebar = useCallback(() => {
    if (isMobile) setOpenMobile((current) => !current);
    else setOpen((current) => !current);
  }, [isMobile]);

  useEffect(() => {
    document.cookie = `${sidebarCookie}=${open}; path=/admin; max-age=${sidebarCookieLifetime}; samesite=lax`;
  }, [open]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "b" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        toggleSidebar();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleSidebar]);

  const value = useMemo(
    () => ({ open, openMobile, isMobile, setOpenMobile, toggleSidebar }),
    [open, openMobile, isMobile, toggleSidebar],
  );

  return (
    <SidebarContext.Provider value={value}>
      <div
        data-slot="sidebar-wrapper"
        style={{ "--sidebar-width": "16rem", "--sidebar-width-icon": "4.25rem", ...style } as CSSProperties}
        className={cn("flex min-h-svh w-full", className)}
        {...props}
      />
    </SidebarContext.Provider>
  );
}

function Sidebar({ children }: { children: ReactNode }) {
  const { isMobile, open, openMobile, setOpenMobile } = useSidebar();

  if (isMobile) {
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetContent side="left" showCloseButton={false} className="w-72 bg-sidebar text-sidebar-foreground">
          <SheetTitle className="sr-only">Naviqasiya</SheetTitle>
          <SheetDescription className="sr-only">Admin panelinin bölmələri</SheetDescription>
          <div className="group/sidebar flex h-full flex-col">{children}</div>
        </SheetContent>
      </Sheet>
    );
  }

  return (
    <aside
      data-slot="sidebar"
      data-collapsible={open ? "full" : "icon"}
      className="group/sidebar hidden w-(--sidebar-width) shrink-0 bg-sidebar text-sidebar-foreground data-[collapsible=icon]:w-(--sidebar-width-icon) lg:block"
    >
      <div className="sticky top-0 flex h-svh flex-col">{children}</div>
    </aside>
  );
}

function SidebarTrigger({ className, ...props }: ComponentProps<typeof Button>) {
  const { toggleSidebar } = useSidebar();
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Menyunu aç və ya bağla"
      className={className}
      onClick={toggleSidebar}
      {...props}
    >
      <SidebarLeft />
    </Button>
  );
}

function SidebarInset({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="sidebar-inset" className={cn("flex min-w-0 flex-1 flex-col", className)} {...props} />;
}

function SidebarHeader({ className, ...props }: ComponentProps<"div">) {
  return <div data-slot="sidebar-header" className={cn("shrink-0 p-3", className)} {...props} />;
}

function SidebarContent({ className, ...props }: ComponentProps<"nav">) {
  return (
    <nav
      data-slot="sidebar-content"
      aria-label="Əsas menyu"
      className={cn("flex min-h-0 flex-1 flex-col gap-4 overflow-x-hidden overflow-y-auto p-3 pt-0 [scrollbar-width:none]", className)}
      {...props}
    />
  );
}

function SidebarGroup({ label, children }: { label: string | null; children: ReactNode }) {
  return (
    <div data-slot="sidebar-group">
      {label ? (
        <>
          <p className="px-3 pb-1 text-xs font-bold tracking-wider text-sidebar-foreground/55 uppercase group-data-[collapsible=icon]/sidebar:hidden">
            {label}
          </p>
          <div className="mx-2 mb-2 hidden h-px bg-sidebar-border group-data-[collapsible=icon]/sidebar:block" />
        </>
      ) : null}
      <ul className="flex flex-col gap-0.5">{children}</ul>
    </div>
  );
}

function SidebarMenuItem(props: ComponentProps<"li">) {
  return <li data-slot="sidebar-menu-item" {...props} />;
}

function SidebarMenuButton({
  asChild = false,
  isActive = false,
  tooltip,
  className,
  ...props
}: ComponentProps<"button"> & { asChild?: boolean; isActive?: boolean; tooltip: string }) {
  const Comp = asChild ? Slot.Root : "button";
  const { isMobile, open } = useSidebar();

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Comp
          data-slot="sidebar-menu-button"
          data-active={isActive}
          className={cn(
            "flex h-9 w-full cursor-pointer items-center gap-3 overflow-hidden rounded-md px-3 text-sm font-medium text-sidebar-foreground/80 outline-none group-data-[collapsible=icon]/sidebar:justify-center group-data-[collapsible=icon]/sidebar:px-0 hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring data-[active=true]:bg-sidebar-primary data-[active=true]:font-bold data-[active=true]:text-sidebar-primary-foreground data-[active=true]:shadow-[inset_0_-3px_0_0_var(--cobalt-deep)] [&>span]:truncate group-data-[collapsible=icon]/sidebar:[&>span]:sr-only [&_svg]:size-4.5 [&_svg]:shrink-0",
            className,
          )}
          {...props}
        />
      </TooltipTrigger>
      <TooltipContent side="right" hidden={open || isMobile}>
        {tooltip}
      </TooltipContent>
    </Tooltip>
  );
}

export {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
};
