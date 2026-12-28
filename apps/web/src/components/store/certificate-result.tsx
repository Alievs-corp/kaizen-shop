"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { AccountGate, useOwn } from "@/components/store/account-gate";
import { CertificateCode } from "@/components/store/certificate-code";
import { certificateTone } from "@/components/store/certificate-status";
import { endSession } from "@/components/store/session-store";
import { PanelAlert, PanelSkeleton } from "@/components/store/status-panel";
import { TransitionLink } from "@/components/store/transition-link";
import { useCertificatePayment } from "@/components/store/use-payment";
import { useNow } from "@/hooks/use-now";
import type { OwnCertificate } from "@/lib/api/types";
import { statusOf } from "@/lib/backend";
import { certificateRefresh, certificateState } from "@/lib/certificates";
import { formatDateTime } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

function PayAgain({ certificate, onChanged }: { certificate: OwnCertificate; onChanged: () => void }) {
  const t = useTranslations("certificates");
  const pay = useCertificatePayment();
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<"changed" | "failed" | null>(null);
  const { id, amount, validMonths } = certificate;

  async function start() {
    setBusy(true);
    setProblem(null);
    try {
      await pay({ requestId: id, amount, validMonths });
    } catch (error) {
      const status = statusOf(error);
      if (status === 401) endSession();
      else setProblem(status === 409 ? "changed" : "failed");
      if (status === 409) onChanged();
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      {problem && <PanelAlert>{t(`problem.${problem}`)}</PanelAlert>}
      <button type="button" onClick={start} disabled={busy} className="btn btn-sakura">
        {busy ? t("wait") : t("pay", { amount: formatPrice(amount) })}
      </button>
    </div>
  );
}

function Result({ id }: { id: string }) {
  const t = useTranslations("certificates");
  const now = useNow();
  const { data, failure, loading, reload } = useOwn<OwnCertificate>(`/me/certificates/${id}`, certificateRefresh);

  if (loading) return <PanelSkeleton label={t("loading")} />;

  if (!data) {
    return (
      <div role="alert" className="flex flex-col items-center gap-4 py-12 text-center">
        <p className="font-extrabold">{t(failure === 404 ? "missing" : "listFailed")}</p>
        <button type="button" onClick={reload} className="btn btn-sun">
          {t("retry")}
        </button>
      </div>
    );
  }

  const state = certificateState(data, now);
  return (
    <section className={cn("cel max-w-2xl space-y-4 p-5 sm:p-6", certificateTone(state))}>
      <p className="font-extrabold">{t("named", { amount: formatPrice(data.amount) })}</p>
      <div role="status" className="space-y-2">
        <h2 className="display text-5xl">{t(`state.${state}`)}</h2>
        <p className="font-bold">{t(`explain.${state}`)}</p>
      </div>
      {data.status === "PAID" && data.ending && (
        <>
          <p className="font-medium">
            {data.expiresAt ? t("expiresOn", { date: formatDateTime(data.expiresAt) }) : t("neverExpires")}
          </p>
          <CertificateCode id={id} ending={data.ending} usable={state === "ready"} />
        </>
      )}
      {state === "waiting" && <PayAgain certificate={data} onChanged={reload} />}
      <TransitionLink href="/account/certificates" transitionLabel="マイページ" className="chip min-h-11">
        {t("mine")}
      </TransitionLink>
    </section>
  );
}

export function CertificateResult({ id }: { id: string }) {
  return <AccountGate nav={false}>{() => <Result id={id} />}</AccountGate>;
}
