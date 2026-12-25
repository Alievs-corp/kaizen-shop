"use client";

import { useTranslations } from "next-intl";
import { useRef, useState, type ReactNode } from "react";

import { Assistant } from "@/components/store/assistant";
import { SupportChat } from "@/components/store/support-chat";

export function SupportDesk({ children }: { children: ReactNode }) {
  const t = useTranslations("support");
  const [draft, setDraft] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const staff = useRef<HTMLElement>(null);

  function handOver(question: string) {
    setDraft(question);
    setSelected("new");
    staff.current?.focus({ preventScroll: true });
    staff.current?.scrollIntoView({ block: "start" });
  }

  return (
    <div className="wrap grid items-start gap-8 py-10 sm:py-14 lg:grid-cols-2">
      <Assistant onHandover={handOver} />
      {children}
      <section
        ref={staff}
        tabIndex={-1}
        aria-labelledby="staff-title"
        className="cel scroll-mt-28 space-y-5 bg-paper p-5 sm:p-6 lg:col-span-2"
      >
        <div>
          <h2 id="staff-title" className="display text-4xl sm:text-5xl">
            {t("staffTitle")}
          </h2>
          <p className="mt-3 font-medium">{t("staffText")}</p>
        </div>
        <SupportChat draft={draft} onDraft={setDraft} selected={selected} onSelect={setSelected} />
      </section>
    </div>
  );
}
