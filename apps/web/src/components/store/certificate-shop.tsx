"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { askToSignIn, endSession, useSession } from "@/components/store/session-store";
import { PanelAlert, StatusPanel } from "@/components/store/status-panel";
import { TransitionLink } from "@/components/store/transition-link";
import { useCertificatePayment } from "@/components/store/use-payment";
import { useRouter } from "@/i18n/navigation";
import type { CertificateOffer } from "@/lib/api/types";
import { statusOf } from "@/lib/backend";
import { formatDay } from "@/lib/dates";
import { formatPrice } from "@/lib/money";

type Problem = "changed" | "tooMany" | "closed" | "failed";

function problemOf(status: number): Problem {
  if (status === 409) return "changed";
  if (status === 429) return "tooMany";
  return status === 503 ? "closed" : "failed";
}

export function CertificateShop({ offer }: { offer: CertificateOffer }) {
  const t = useTranslations("certificates");
  const router = useRouter();
  const user = useSession();
  const pay = useCertificatePayment();
  const [chosen, setChosen] = useState({ amount: offer.amounts[0] ?? "", requestId: "" });
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const amount = offer.amounts.includes(chosen.amount) ? chosen.amount : (offer.amounts[0] ?? "");

  async function buy() {
    const requestId = chosen.amount === amount && chosen.requestId ? chosen.requestId : crypto.randomUUID();
    setChosen({ amount, requestId });
    setBusy(true);
    setProblem(null);
    try {
      await pay({ requestId, amount, validMonths: offer.validMonths });
    } catch (error) {
      const status = statusOf(error);
      setBusy(false);
      if (status === 401) {
        endSession();
        return;
      }
      setProblem(problemOf(status));
      if (status === 409) {
        setChosen({ amount, requestId: "" });
        router.refresh();
      }
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr] lg:items-start">
      <section className="cel min-w-0 space-y-5 bg-paper p-5 sm:p-6">
        <fieldset disabled={busy}>
          <legend className="display mb-4 text-4xl">{t("choose")}</legend>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {offer.amounts.map((value) => (
              <label
                key={value}
                className="flex min-h-20 cursor-pointer items-center justify-center rounded-cel border-2 border-ink bg-paper px-3 text-2xl font-extrabold has-checked:bg-sun has-checked:shadow-cel has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-cobalt"
              >
                <input
                  type="radio"
                  name="certificate-amount"
                  value={value}
                  checked={value === amount}
                  onChange={() => setChosen({ amount: value, requestId: "" })}
                  className="sr-only"
                />
                {formatPrice(value)}
              </label>
            ))}
          </div>
        </fieldset>
        <p className="font-bold">
          {offer.validMonths !== null && offer.expiresAt !== null
            ? t("validUntil", { months: offer.validMonths, date: formatDay(offer.expiresAt) })
            : t("neverExpires")}
        </p>
        {problem && <PanelAlert>{t(`problem.${problem}`)}</PanelAlert>}
        <button
          type="button"
          onClick={() => (user ? buy() : askToSignIn(() => undefined))}
          disabled={busy || user === undefined}
          className="btn btn-sakura"
        >
          {busy ? t("wait") : user === null ? t("signIn") : t("pay", { amount: formatPrice(amount) })}
        </button>
        <p className="text-sm font-medium text-ink-soft">{t("payriff")}</p>
      </section>
      <StatusPanel title={t("terms")} tone="bg-mist">
        <ul className="list-outside list-disc pl-5 space-y-2 font-medium">
          <li>{t("termCode")}</li>
          <li>{t("termParts")}</li>
          <li>{t("termCard")}</li>
          <li>{t("termRefund")}</li>
        </ul>
        <TransitionLink href="/account/certificates" transitionLabel="マイページ" className="chip min-h-11">
          {t("mine")}
        </TransitionLink>
      </StatusPanel>
    </div>
  );
}
