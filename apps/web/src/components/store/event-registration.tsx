"use client";

import { TickCircle } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { PanelAlert, PanelSkeleton, StatusPanel } from "@/components/store/status-panel";
import { askToSignIn, useSession } from "@/components/store/session-store";
import { TransitionLink } from "@/components/store/transition-link";
import { useMoments } from "@/components/store/use-moments";
import { useOwnStatus } from "@/components/store/use-own-status";
import { useRouter } from "@/i18n/navigation";
import { canCancelRegistration, type EventStage } from "@/lib/activity";
import type { ActivityEvent, RegistrationStatus } from "@/lib/api/types";
import { request, statusOf } from "@/lib/backend";

type Change = "PUT" | "DELETE";

type Problem = "registerRefused" | "registerFailed" | "cancelRefused" | "cancelFailed" | "gone";

function problemOf(status: number, change: Change): Problem {
  if (status === 404) return "gone";
  if (change === "PUT") return status === 409 ? "registerRefused" : "registerFailed";
  return status === 409 ? "cancelRefused" : "cancelFailed";
}

export function EventRegistration({ event, stage }: { event: ActivityEvent; stage: EventStage }) {
  const t = useTranslations("activity.registration");
  const { range } = useMoments();
  const user = useSession();
  const router = useRouter();
  const panel = useRef<HTMLElement>(null);
  const path = `/api/backend/activity/events/${encodeURIComponent(event.slug)}/registration`;
  const { status, failed, change, reload } = useOwnStatus<RegistrationStatus>(path, user?.id);
  const [busy, setBusy] = useState(false);
  const [asking, setAsking] = useState(false);
  const [cancelled, setCancelled] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [saved, setSaved] = useState(0);

  useEffect(() => {
    if (saved > 0) panel.current?.focus();
  }, [saved]);

  async function send(method: Change) {
    setBusy(true);
    setProblem(null);
    setCancelled(false);
    try {
      change(await request<RegistrationStatus>(path, { method }));
      setAsking(false);
      setCancelled(method === "DELETE");
      setSaved((value) => value + 1);
      router.refresh();
    } catch (error) {
      const code = statusOf(error);
      if (code === 401) askToSignIn(() => void send(method));
      else {
        setProblem(problemOf(code, method));
        if (code === 409 || code === 404) router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  function register() {
    if (user) void send("PUT");
    else askToSignIn(() => void send("PUT"));
  }

  const alert = <PanelAlert>{problem && t(problem)}</PanelAlert>;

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

  if (user && status?.registered) {
    const upcoming = canCancelRegistration(stage);
    return (
      <StatusPanel
        ref={panel}
        tone={upcoming ? "bg-mint" : "bg-mist"}
        icon={upcoming ? <TickCircle size={32} variant="Bold" className="shrink-0" /> : null}
        title={t(upcoming ? "registered" : `registeredTitle.${stage}`)}
      >
        {upcoming ? (
          <p className="font-bold">
            {range(event.startsAt, event.endsAt)}
            <span className="block break-words">{event.place}</span>
          </p>
        ) : (
          <p className="font-bold">{t(`registeredText.${stage}`)}</p>
        )}
        {alert}
        {asking && upcoming ? (
          <div className="flex flex-wrap items-center gap-2">
            <p className="w-full font-extrabold">{t("cancelAsk")}</p>
            <button
              type="button"
              onClick={() => void send("DELETE")}
              disabled={busy}
              className="chip min-h-11 cursor-pointer bg-sakura"
            >
              {busy ? t("wait") : t("cancelYes")}
            </button>
            <button
              type="button"
              onClick={() => setAsking(false)}
              disabled={busy}
              autoFocus
              className="chip min-h-11 cursor-pointer"
            >
              {t("cancelNo")}
            </button>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <TransitionLink href="/account/activity" transitionLabel="マイページ" className="chip min-h-11">
              {t("toMine")}
            </TransitionLink>
            {upcoming && (
              <button type="button" onClick={() => setAsking(true)} className="chip min-h-11 cursor-pointer">
                {t("cancel")}
              </button>
            )}
          </div>
        )}
      </StatusPanel>
    );
  }

  return (
    <StatusPanel ref={panel} title={t(stage === "open" ? "title" : `closedTitle.${stage}`)}>
      {cancelled && (
        <p role="status" className="font-extrabold">
          {t("cancelled")}
        </p>
      )}
      <p className="font-medium">{t(stage === "open" ? (user ? "text" : "signedOutText") : `closedText.${stage}`)}</p>
      {alert}
      {stage === "open" && (
        <button type="button" onClick={register} disabled={busy} className="btn btn-sun w-full">
          {busy ? t("wait") : t("register")}
        </button>
      )}
    </StatusPanel>
  );
}
