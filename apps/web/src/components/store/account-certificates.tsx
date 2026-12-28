"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";

import { AccountGate } from "@/components/store/account-gate";
import { CertificateCode } from "@/components/store/certificate-code";
import { CertificateStatus } from "@/components/store/certificate-status";
import { PanelAlert, PanelSkeleton } from "@/components/store/status-panel";
import { TransitionLink } from "@/components/store/transition-link";
import { usePages } from "@/components/store/use-pages";
import { useNow } from "@/hooks/use-now";
import type { OwnCertificate } from "@/lib/api/types";
import { certificateState } from "@/lib/certificates";
import { formatDateTime } from "@/lib/dates";
import { formatPrice } from "@/lib/money";

const pageSize = 10;

function CertificateCard({ certificate, now }: { certificate: OwnCertificate; now: number }) {
  const t = useTranslations("certificates");
  const { id, status, amount, balance, ending, expiresAt, paidAt } = certificate;
  const state = certificateState(certificate, now);
  return (
    <li className="cel space-y-3 bg-paper p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="display text-4xl">{formatPrice(amount)}</h2>
        <CertificateStatus state={state} />
      </div>
      <dl className="space-y-1 font-medium">
        <div className="flex flex-wrap justify-between gap-x-4">
          <dt className="text-ink-soft">{t("balance")}</dt>
          <dd className="font-extrabold">{formatPrice(balance)}</dd>
        </div>
        {status === "PAID" && (
          <div className="flex flex-wrap justify-between gap-x-4">
            <dt className="text-ink-soft">{t("expires")}</dt>
            <dd>{expiresAt ? formatDateTime(expiresAt) : t("unlimited")}</dd>
          </div>
        )}
        {paidAt && (
          <div className="flex flex-wrap justify-between gap-x-4">
            <dt className="text-ink-soft">{t("bought")}</dt>
            <dd>{formatDateTime(paidAt)}</dd>
          </div>
        )}
      </dl>
      {status === "PAID" && ending ? (
        <CertificateCode id={id} ending={ending} usable={state === "ready"} />
      ) : (
        <p className="font-medium">{t(`explain.${state}`)}</p>
      )}
    </li>
  );
}

function Certificates() {
  const t = useTranslations("certificates");
  const now = useNow();
  const { items, hasMore, failed, busy, more, reload } = usePages<OwnCertificate>("me/certificates", pageSize, null);

  if (items === null && !failed) return <PanelSkeleton label={t("loading")} />;

  if (items?.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <Image src="/brand/mascot.webp" alt="" width={150} height={304} />
        <p className="text-lg font-extrabold">{t("none")}</p>
        <TransitionLink href="/gift-certificates" transitionLabel="ギフト" className="btn btn-sun">
          {t("toShop")}
        </TransitionLink>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {items && (
        <ul className="grid gap-4 lg:grid-cols-2 lg:items-start">
          {items.map((certificate) => (
            <CertificateCard key={certificate.id} certificate={certificate} now={now} />
          ))}
        </ul>
      )}
      {failed && (
        <>
          <PanelAlert>{t("listFailed")}</PanelAlert>
          <button type="button" onClick={items ? more : reload} className="chip min-h-11 cursor-pointer">
            {t("retry")}
          </button>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        {hasMore && !failed && (
          <button type="button" onClick={more} disabled={busy} className="chip min-h-11 cursor-pointer">
            {busy ? t("loading") : t("more")}
          </button>
        )}
        <TransitionLink href="/gift-certificates" transitionLabel="ギフト" className="chip min-h-11">
          {t("buyMore")}
        </TransitionLink>
      </div>
    </div>
  );
}

export function AccountCertificates() {
  return <AccountGate>{() => <Certificates />}</AccountGate>;
}
