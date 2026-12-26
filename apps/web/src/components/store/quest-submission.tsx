"use client";

import { Clock, Cup } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState, type FormEvent } from "react";

import { AnswerField, OwnAnswer, type AnswerProblem } from "@/components/store/answer-field";
import { PanelAlert, PanelSkeleton, StatusPanel } from "@/components/store/status-panel";
import { askToSignIn, currentUser, useSession } from "@/components/store/session-store";
import { TransitionLink } from "@/components/store/transition-link";
import { useMoments } from "@/components/store/use-moments";
import { useOwnStatus } from "@/components/store/use-own-status";
import { useRouter } from "@/i18n/navigation";
import { checkAnswer } from "@/lib/activity";
import type { Quest, QuestSubmission as Submission } from "@/lib/api/types";
import { request, RequestError } from "@/lib/backend";
import { formatAmount } from "@/lib/money";

type Problem = "refused" | "failed" | "gone";

type Draft = { text: string; owner: string | null };

export function QuestSubmission({ quest }: { quest: Quest }) {
  const t = useTranslations("activity.submission");
  const common = useTranslations("activity.entry");
  const { moment } = useMoments();
  const user = useSession();
  const router = useRouter();
  const panel = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const path = `/api/backend/activity/quests/${encodeURIComponent(quest.slug)}/submission`;
  const { status: submission, failed, change, reload } = useOwnStatus<Submission>(path, user?.id);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [answerProblem, setAnswerProblem] = useState<AnswerProblem | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(0);

  const current = submission?.status;

  useEffect(() => {
    if (saved > 0) panel.current?.focus();
  }, [saved, current]);

  const { phase } = quest;
  const rejected = current === "REJECTED";
  const ownDraft = draft && (!draft.owner || !user || draft.owner === user.id) ? draft : null;
  const answer = ownDraft?.text ?? submission?.answer ?? "";

  async function resume() {
    const signedIn = currentUser();
    const owner = user?.id ?? ownDraft?.owner ?? null;
    if (!signedIn || (owner && owner !== signedIn.id)) return setDraft(null);
    setDraft({ text: answer, owner: signedIn.id });
    setBusy(true);
    setProblem(null);
    const found = await request<Submission>(path).catch(() => null);
    setBusy(false);
    if (!found) return setProblem("failed");
    change(found);
    if (found.status === null || (rejected && found.status === "REJECTED")) return send();
    if (found.status !== "REJECTED") setProblem("refused");
    setSaved((value) => value + 1);
  }

  async function send() {
    setBusy(true);
    setProblem(null);
    try {
      change(await request<Submission>(path, { method: "POST", body: { answer: answer.trim() } }));
      setDraft(null);
      setSaved((value) => value + 1);
    } catch (error) {
      const { status: code, fields } = error instanceof RequestError ? error : new RequestError(0);
      if (code === 401) askToSignIn(() => void resume());
      else if (fields.answer) setAnswerProblem(checkAnswer(answer) ?? "answerMissing");
      else {
        setProblem(code === 409 ? "refused" : code === 404 ? "gone" : "failed");
        if (code === 409) {
          reload();
          setSaved((value) => value + 1);
        }
        if (code === 409 || code === 404) router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const invalid = checkAnswer(answer);
    setAnswerProblem(invalid);
    if (invalid) return field.current?.focus();
    if (user) void send();
    else askToSignIn(() => void resume());
  }

  if (user === undefined || (user && !submission && !failed)) return <PanelSkeleton label={common("loading")} />;

  if (user && !submission) {
    return (
      <StatusPanel ref={panel} title={t("title")}>
        <PanelAlert>{t("checkFailed")}</PanelAlert>
        <button type="button" onClick={reload} className="btn btn-paper">
          {common("retry")}
        </button>
      </StatusPanel>
    );
  }

  const mine = (
    <TransitionLink href="/account/activity" transitionLabel="マイページ" className="chip min-h-11">
      {common("toMine")}
    </TransitionLink>
  );

  if (submission?.status === "PENDING" || submission?.status === "APPROVED") {
    const { status } = submission;
    const approved = status === "APPROVED";
    return (
      <StatusPanel
        ref={panel}
        tone={approved ? "bg-mint" : "bg-sun"}
        icon={
          approved ? (
            <Cup size={36} variant="Bold" className="shrink-0" />
          ) : (
            <Clock size={32} variant="Bold" className="shrink-0" />
          )
        }
        title={t(`status.${status}`)}
      >
        <PanelAlert>{problem && t(problem === "refused" ? "alreadySent" : problem)}</PanelAlert>
        <p className="font-bold">
          {t(`statusText.${status === "PENDING" && phase === "FULL" ? "PENDING_FULL" : status}`, { amount: formatAmount(submission.reward ?? quest.reward) })}
        </p>
        {submission.answer && <OwnAnswer>{submission.answer}</OwnAnswer>}
        {mine}
      </StatusPanel>
    );
  }

  const refusal = rejected && submission?.reason && (
    <div className="rounded-cel border-2 border-danger bg-paper p-4">
      <p className="text-sm font-extrabold text-danger">{t("reason")}</p>
      <p className="mt-1 font-bold break-words whitespace-pre-line">{submission.reason}</p>
    </div>
  );

  if (phase !== "OPEN") {
    return (
      <StatusPanel ref={panel} title={rejected ? t("status.REJECTED") : t(`closedTitle.${phase}`)}>
        <PanelAlert>{problem && t(problem)}</PanelAlert>
        {refusal}
        <p className="font-medium">{t(`closedText.${phase}`, { moment: moment(quest.opensAt) })}</p>
        {rejected && submission?.answer && <OwnAnswer>{submission.answer}</OwnAnswer>}
        {rejected && mine}
        {!user && phase !== "UPCOMING" && (
          <button type="button" onClick={() => askToSignIn(() => undefined)} className="btn btn-paper">
            {common("signInForResult")}
          </button>
        )}
      </StatusPanel>
    );
  }

  return (
    <StatusPanel ref={panel} title={t(rejected ? "status.REJECTED" : "title")}>
      <form onSubmit={submit} noValidate className="space-y-4">
        {refusal}
        <p className="font-medium">{t(rejected ? "againText" : user ? "text" : "signedOutText")}</p>
        {quest.maxWinners !== null && <p className="font-medium">{t("limited")}</p>}
        <AnswerField
          ref={field}
          value={answer}
          problem={answerProblem}
          onChange={(value) => {
            setDraft({ text: value, owner: user?.id ?? null });
            setAnswerProblem(null);
          }}
        />
        <PanelAlert>{problem && t(problem)}</PanelAlert>
        <button type="submit" disabled={busy} className="btn btn-sun w-full">
          {busy ? common("wait") : t(rejected ? "sendAgain" : "send")}
        </button>
      </form>
    </StatusPanel>
  );
}
