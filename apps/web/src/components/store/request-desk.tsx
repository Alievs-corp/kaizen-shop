"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { MyRequests } from "@/components/store/my-requests";
import { RequestForm } from "@/components/store/request-form";
import { useSession } from "@/components/store/session-store";
import { useRouter } from "@/i18n/navigation";

export function RequestDesk({ suggestion, personal }: { suggestion: string; personal: boolean }) {
  const t = useTranslations("wishlist");
  const user = useSession();
  const router = useRouter();
  const [version, setVersion] = useState(0);
  const outdated = Boolean(user) && !personal;

  useEffect(() => {
    if (outdated) router.refresh();
  }, [outdated, router]);

  return (
    <div className="space-y-8">
      <section id="new-request" className="cel scroll-mt-28 bg-mist p-5 sm:p-6">
        <h2 className="display text-4xl">{t("newTitle")}</h2>
        <p className="mt-2 mb-5 font-medium text-ink-soft">{t("newText")}</p>
        <RequestForm key={suggestion} suggestion={suggestion} onSent={() => setVersion((value) => value + 1)} />
      </section>
      {user && <MyRequests key={user.id} version={version} />}
    </div>
  );
}
