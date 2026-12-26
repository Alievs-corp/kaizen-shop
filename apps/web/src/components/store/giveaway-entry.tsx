"use client";

import { Cup, TickCircle } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { AnswerField, OwnAnswer, type AnswerProblem } from "@/components/store/answer-field";
import { PanelAlert, PanelSkeleton, StatusPanel } from "@/components/store/status-panel";
import { askToSignIn, useSession } from "@/components/store/session-store";
import { TransitionLink } from "@/components/store/transition-link";
import { useMoments } from "@/components/store/use-moments";
import { useOwnStatus } from "@/components/store/use-own-status";
import { useRouter } from "@/i18n/navigation";
import { checkAnswer } from "@/lib/activity";
import type { EntryResult, EntryStatus, Giveaway } from "@/lib/api/types";
import { request, RequestError } from "@/lib/backend";

type Problem = "enterRefused" | "enterFailed" | "gone";

const resultTone: Record<EntryResult, string> = { PENDING: "bg-mint", WON: "bg-sun", LOST: "bg-mist" };

export function GiveawayEntry({ giveaway }: { giveaway: Giveaway }) {
  const t = useTranslations("activity.entry");
  const { moment } = useMoments();
  const user = useSession();
  const router = useRouter();
  const panel = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const path = `/api/backend/activity/giveaways/${encodeURIComponent(giveaway.slug)}/entry`;
  const { status, failed, change, reload } = useOwnStatus<EntryStatus>(path, user?.id);
  const [answer, setAnswer] = useState("");
  const [answerProblem, setAnswerProblem] = useState<AnswerProblem | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(0);

  useEffect(() => {
    if (saved > 0) panel.current?.focus();
  }, [saved]);
  const contest = giveaway.kind === "CONTEST";
  const { phase } = giveaway;

  async function enter() {
    setBusy(true);
    setProblem(null);
    try {
      const body = { answer: contest ? answer.trim() : "" };
      change(await request<EntryStatus>(path, { method: "POST", body }));
      setSaved((value) => value + 1);
    } catch (error) {
      const { status: code, fields } = error instanceof RequestError ? error : new RequestError(0);
      if (code === 401) askToSignIn(() => void enter());
      else if (fields.answer) setAnswerProblem(checkAnswer(answer) ?? "answerMissing");
      else {
        setProblem(code === 409 ? "enterRefused" : code === 404 ? "gone" : "enterFailed");
        if (code === 409) reload();
        if (code === 409 || code === 404) router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const invalid = contest ? checkAnswer(answer) : null;
    setAnswerProblem(invalid);
    if (invalid) return field.current?.focus();
    if (user) void enter();
    else askToSignIn(() => void enter());
  }

  if (user === undefined || (user && !status && !failed)) return <PanelSkeleton label={t("loading")} />;

  if (user && !status) {
    return (
      <StatusPanel ref={panel} title={t("title")}>
        <PanelAlert>{t("checkFailed")}</PanelAlert>
        <button type="button" onClick={reload} className="btn btn-paper">
          {t("retry")}
        </button>
      </StatusPanel>
    );
  }

  if (user && status?.entered) {
    const result = status.result ?? "PENDING";
    return (
      <StatusPanel
        ref={panel}
        tone={resultTone[result]}
        icon={
          result === "WON" ? (
            <Cup size={36} variant="Bold" className="shrink-0" />
          ) : result === "PENDING" ? (
            <TickCircle size={32} variant="Bold" className="shrink-0" />
          ) : null
        }
        title={t(`result.${result}`)}
      >
        <PanelAlert>{problem && t(problem)}</PanelAlert>
        <p className="font-bold break-words">{t(`resultText.${result}`, { prize: giveaway.prize })}</p>
        {status.answer && <OwnAnswer>{status.answer}</OwnAnswer>}
        <div className="flex flex-wrap gap-2">
          <TransitionLink href="/account/activity" transitionLabel="マイページ" className="chip min-h-11">
            {t("toMine")}
          </TransitionLink>
          {result === "WON" && (
            <TransitionLink href="/contact" className="chip min-h-11">
              {t("contact")}
            </TransitionLink>
          )}
        </div>
      </StatusPanel>
    );
  }

  if (phase !== "OPEN") {
    return (
      <StatusPanel ref={panel} title={t(`closedTitle.${phase}`)}>
        <PanelAlert>{problem && t(problem)}</PanelAlert>
        <p className="font-medium">{t(`closedText.${phase}`, { moment: moment(giveaway.opensAt) })}</p>
        {!user && phase !== "UPCOMING" && (
          <button type="button" onClick={() => askToSignIn(() => undefined)} className="btn btn-paper">
            {t("signInForResult")}
          </button>
        )}
      </StatusPanel>
    );
  }

  return (
    <StatusPanel ref={panel} title={t("title")}>
      <form onSubmit={submit} noValidate className="space-y-4">
        <p className="font-medium">{t(user ? (contest ? "contestText" : "text") : "signedOutText")}</p>
        {contest && (
          <AnswerField
            ref={field}
            value={answer}
            problem={answerProblem}
            onChange={(value) => {
              setAnswer(value);
              setAnswerProblem(null);
            }}
          />
        )}
        <PanelAlert>{problem && t(problem)}</PanelAlert>
        <button type="submit" disabled={busy} className="btn btn-sun w-full">
          {busy ? t("wait") : t("enter")}
        </button>
      </form>
    </StatusPanel>
  );
}
