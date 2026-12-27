"use client";

import { useSearchParams } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState, type FormEvent } from "react";

import { useOwn } from "@/components/store/account-gate";
import { endSession } from "@/components/store/session-store";
import { ShareButton } from "@/components/store/share-button";
import { PanelAlert, PanelSkeleton, StatusPanel } from "@/components/store/status-panel";
import { getPathname } from "@/i18n/navigation";
import type { ReferralStatus } from "@/lib/api/types";
import { request, RequestError, statusOf } from "@/lib/backend";
import { maxCodeLength } from "@/lib/cart-offers";
import { referralProblem, type ReferralProblem } from "@/lib/loyalty";
import { comparePrices, formatAmount } from "@/lib/money";

const inviteParameter = "invite";

function FriendCode({ onAccepted }: { onAccepted: (status: ReferralStatus) => void }) {
  const t = useTranslations("bonuses");
  const account = useTranslations("account");
  const locale = useLocale();
  const id = useId();
  const invite = useSearchParams().get(inviteParameter);
  const [code, setCode] = useState(() => (invite ?? "").trim().slice(0, maxCodeLength));
  const [problem, setProblem] = useState<ReferralProblem | "codeMissing" | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (!code.trim()) {
      setProblem("codeMissing");
      document.getElementById(id)?.focus();
      return;
    }
    setBusy(true);
    setProblem(null);
    try {
      const body = { code: code.trim() };
      onAccepted(await request<ReferralStatus>("/api/backend/me/referral", { method: "POST", body, locale }));
    } catch (error) {
      if (statusOf(error) === 401) endSession();
      else setProblem(error instanceof RequestError ? referralProblem(error) : "failed");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="border-mist-deep space-y-2 border-t-2 pt-4">
      <label htmlFor={id} className="block font-extrabold">
        {t("friendCode")}
      </label>
      <p id={`${id}-hint`} className="text-ink-soft text-sm font-medium">
        {t("friendCodeHint")}
      </p>
      <div className="flex items-center gap-2">
        <input
          id={id}
          className="field aria-invalid:border-danger min-w-0 flex-1"
          value={code}
          maxLength={maxCodeLength}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          onChange={(event) => setCode(event.target.value)}
          aria-invalid={problem !== null}
          aria-describedby={problem ? `${id}-hint ${id}-error` : `${id}-hint`}
        />
        <button type="submit" aria-disabled={busy} className="chip min-h-12 cursor-pointer">
          {busy ? account("wait") : t("sendCode")}
        </button>
      </div>
      {problem && (
        <p id={`${id}-error`} role="alert" className="text-danger text-sm font-bold">
          {t(`referralProblem.${problem}`)}
        </p>
      )}
    </form>
  );
}

export function ReferralPanel() {
  const t = useTranslations("bonuses");
  const account = useTranslations("account");
  const locale = useLocale();
  const { data, loading, reload } = useOwn<ReferralStatus>("/me/referral");
  const [accepted, setAccepted] = useState<ReferralStatus | null>(null);
  const status = accepted ?? data;

  if (loading) return <PanelSkeleton label={account("loading")} />;

  if (!status) {
    return (
      <StatusPanel title={t("referral")} tone="bg-paper">
        <PanelAlert>{t("referralFailed")}</PanelAlert>
        <button type="button" onClick={reload} className="btn btn-sun">
          {account("retry")}
        </button>
      </StatusPanel>
    );
  }

  const rewards = comparePrices(status.referrerBonus, "0") > 0 || comparePrices(status.refereeBonus, "0") > 0;
  const path = `${getPathname({ href: "/account/bonuses", locale })}?${inviteParameter}=${encodeURIComponent(status.code)}`;
  return (
    <StatusPanel title={t("referral")} tone="bg-paper">
      <p className="font-medium">
        {rewards
          ? t("referralText", {
              own: formatAmount(status.referrerBonus),
              friend: formatAmount(status.refereeBonus),
            })
          : t("referralNoReward")}
      </p>
      <div className="flex flex-wrap items-start gap-4">
        <div>
          <p className="text-sm font-extrabold">{t("ownCode")}</p>
          <p translate="no" className="display text-5xl break-all select-all">
            {status.code}
          </p>
        </div>
        <ShareButton title={t("shareTitle")} path={path} />
      </div>
      <dl className="flex flex-wrap gap-x-8 gap-y-2 font-bold">
        <div className="flex gap-2">
          <dt>{t("invited")}</dt>
          <dd>{status.invited}</dd>
        </div>
        <div className="flex gap-2">
          <dt>{t("rewarded")}</dt>
          <dd>{status.rewarded}</dd>
        </div>
      </dl>
      <div role="status" className="font-bold empty:hidden">
        {status.invitedBySomeone ? t("friendAccepted") : null}
      </div>
      {!status.invitedBySomeone && <FriendCode onAccepted={setAccepted} />}
    </StatusPanel>
  );
}
