"use client";

import { useLocale, useTranslations } from "next-intl";
import { useId, useState } from "react";

import { useBackend } from "@/hooks/use-backend";
import { backend } from "@/lib/api/browser";
import type { NotificationPreferences } from "@/lib/api/support";

const topics = ["newProducts", "inApp", "sms"] as const;

export function ConsentSettings() {
  const t = useTranslations("notifications");
  const locale = useLocale();
  const id = useId();
  const { data, loading, reload } = useBackend<NotificationPreferences>("/notifications/preferences");
  const [saved, setSaved] = useState<NotificationPreferences | null>(null);
  const [saving, setSaving] = useState(false);
  const [outcome, setOutcome] = useState<"saved" | "failed" | null>(null);
  const current = saved ?? data;

  async function change(topic: (typeof topics)[number], wanted: boolean) {
    if (!current || saving) return;
    setSaving(true);
    setOutcome(null);
    try {
      const body = { ...current, [topic]: wanted };
      setSaved(await backend<NotificationPreferences>("/notifications/preferences", { method: "PUT", body, locale }));
      setOutcome("saved");
    } catch {
      setOutcome("failed");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <div className="h-56 animate-pulse rounded-cel bg-mist" aria-busy="true" />;

  return (
    <section className="cel space-y-5 bg-paper p-5 sm:p-6">
      <h2 className="display text-4xl">{t("consentTitle")}</h2>
      <p className="font-medium">{t("consentText")}</p>
      {current ? (
        <ul className="space-y-4">
          {topics.map((topic) => (
            <li key={topic} className="flex items-start gap-3">
              <input
                id={`${id}-${topic}`}
                type="checkbox"
                checked={current[topic]}
                aria-disabled={saving}
                aria-describedby={`${id}-${topic}-hint`}
                onChange={(event) => change(topic, event.target.checked)}
                className="mt-0.5 size-6 shrink-0 cursor-pointer accent-cobalt"
              />
              <div>
                <label htmlFor={`${id}-${topic}`} className="cursor-pointer font-extrabold">
                  {t(`topics.${topic}`)}
                </label>
                <p id={`${id}-${topic}-hint`} className="text-sm font-medium text-ink-soft">
                  {t(`topics.${topic}Hint`)}
                </p>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <button type="button" onClick={reload} className="btn btn-sun">
          {t("retry")}
        </button>
      )}
      <p role="status" className="min-h-6 font-bold">
        {outcome === "saved" && t("saved")}
        {outcome === "failed" && <span className="text-danger">{t("saveFailed")}</span>}
      </p>
    </section>
  );
}
