"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { useEffect, type ReactNode } from "react";

import { askToSignIn, endSession, useSession } from "@/components/store/session-store";
import { TransitionLink } from "@/components/store/transition-link";
import { useBackend, type Loaded } from "@/hooks/use-backend";
import { usePathname } from "@/i18n/navigation";
import type { User } from "@/lib/api/types";

const pages = [
  { href: "/account", key: "overview" },
  { href: "/account/orders", key: "orders" },
  { href: "/account/bonuses", key: "bonuses" },
  { href: "/account/certificates", key: "certificates" },
  { href: "/account/profile", key: "profile" },
  { href: "/account/addresses", key: "addresses" },
] as const;

function isCurrent(pathname: string, href: string): boolean {
  return pathname === href || (href !== "/account" && pathname.startsWith(`${href}/`));
}

function AccountNav() {
  const t = useTranslations("account");
  const pathname = usePathname();
  return (
    <nav aria-label={t("sections")} className="mb-8 flex flex-wrap gap-2">
      {pages.map(({ href, key }) => (
        <TransitionLink
          key={href}
          href={href}
          transitionLabel="マイページ"
          aria-current={isCurrent(pathname, href) ? "true" : undefined}
          className="chip min-h-11"
        >
          {t(`pages.${key}`)}
        </TransitionLink>
      ))}
    </nav>
  );
}

export function useOwn<T>(path: string, refreshEvery?: (data: T) => number): Loaded<T> {
  const loaded = useBackend<T>(path, refreshEvery);
  useEffect(() => {
    if (loaded.failure === 401) endSession();
  }, [loaded.failure]);
  return loaded;
}

export function AccountGate({
  children,
  signedOut,
  nav = true,
}: {
  children: (user: User) => ReactNode;
  signedOut?: string;
  nav?: boolean;
}) {
  const t = useTranslations("account");
  const user = useSession();

  if (user === undefined) {
    return (
      <div role="status" className="grid gap-6 lg:grid-cols-2">
        <span className="sr-only">{t("loading")}</span>
        <div className="h-48 animate-pulse rounded-cel bg-mist" />
        <div className="h-48 animate-pulse rounded-cel bg-mist" />
      </div>
    );
  }

  if (user === null) {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <Image src="/brand/mascot.webp" alt="" width={150} height={304} />
        <p className="max-w-md text-lg font-extrabold text-balance">{signedOut ?? t("signedOut")}</p>
        <button type="button" onClick={() => askToSignIn(() => undefined)} className="btn btn-sun">
          {t("signIn")}
        </button>
      </div>
    );
  }

  return (
    <div key={user.id}>
      {nav && <AccountNav />}
      {children(user)}
    </div>
  );
}
