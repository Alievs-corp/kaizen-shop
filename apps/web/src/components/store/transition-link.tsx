"use client";

import type { ComponentProps, MouseEvent } from "react";

import { useEyecatch } from "@/components/motion/eyecatch";
import { Link, usePathname } from "@/i18n/navigation";

type Props = Omit<ComponentProps<typeof Link>, "href"> & { href: string; transitionLabel?: string };

export function TransitionLink({ href, transitionLabel, onClick, target, ...props }: Props) {
  const navigate = useEyecatch();
  const pathname = usePathname();

  function handle(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || !navigate || target) return;
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const next = new URL(href, window.location.origin);
    if (next.pathname === pathname) return;
    event.preventDefault();
    navigate(href, transitionLabel);
  }

  return <Link href={href} onClick={handle} target={target} {...props} />;
}
