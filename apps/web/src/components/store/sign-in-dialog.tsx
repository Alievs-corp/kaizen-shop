"use client";

import { CloseCircle } from "iconsax-reactjs";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { syncFavourites } from "@/components/store/favourites-store";
import { cancelSignIn, completeSignIn, useSignInRequest } from "@/components/store/session-store";
import { useCountdown } from "@/hooks/use-countdown";
import { useRouter } from "@/i18n/navigation";
import type { CodeRequest, User } from "@/lib/api/types";
import { request, statusOf } from "@/lib/backend";
import { normalizePhone } from "@/lib/phone";

type Problem = "phoneInvalid" | "codeInvalid" | "codeRejected" | "tooMany" | "failed";

function problemOf(error: unknown, rejected: Problem): Problem {
  const status = statusOf(error);
  if (status === 429) return "tooMany";
  return status === 400 || status === 401 ? rejected : "failed";
}

function SignIn() {
  const t = useTranslations("signIn");
  const locale = useLocale();
  const router = useRouter();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [phone, setPhone] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [lastSentTo, setLastSentTo] = useState<string | null>(null);
  const { left: resendIn, start: startCountdown } = useCountdown();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [resent, setResent] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  useEffect(() => {
    const node = dialog.current;
    if (!node || node.open) return;
    node.showModal();
    node.querySelector("input")?.focus();
  }, []);

  async function run(rejected: Problem, task: () => Promise<void>) {
    setBusy(true);
    setProblem(null);
    setResent(false);
    try {
      await task();
    } catch (error) {
      setProblem(problemOf(error, rejected));
    } finally {
      setBusy(false);
    }
  }

  async function sendCode(to: string) {
    const { resendAfterSeconds } = await request<CodeRequest>("/api/session/otp", {
      method: "POST",
      body: { phone: to },
      locale,
    });
    startCountdown(resendAfterSeconds);
    setLastSentTo(to);
    setSentTo(to);
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (sentTo === null) {
      const to = normalizePhone(phone);
      if (!to) return setProblem("phoneInvalid");
      if (to === lastSentTo && resendIn > 0) {
        setProblem(null);
        return setSentTo(to);
      }
      return void run("phoneInvalid", () => sendCode(to));
    }
    if (!/^\d{4,8}$/.test(code.trim())) return setProblem("codeInvalid");
    void run("codeRejected", async () => {
      const user = await request<User>("/api/session/verify", {
        method: "POST",
        body: { phone: sentTo, code: code.trim() },
        locale,
      });
      dialog.current?.close();
      completeSignIn(user);
      void syncFavourites();
      router.refresh();
    });
  }

  function changePhone() {
    setSentTo(null);
    setCode("");
    setProblem(null);
    setResent(false);
  }

  const field = {
    id: `${id}-field`,
    className: "field aria-invalid:border-danger",
    "aria-invalid": problem !== null,
    "aria-describedby": `${id}-text ${id}-problem`,
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby={`${id}-title`}
      onClose={cancelSignIn}
      className="rise cel m-auto w-[min(100%-2rem,27rem)] bg-paper p-6 text-ink backdrop:bg-veil max-sm:mb-0 max-sm:w-full max-sm:max-w-none max-sm:rounded-b-none max-sm:pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <div className="flex items-start justify-between gap-4">
          <h2 id={`${id}-title`} className="display text-4xl">
            {t("title")}
          </h2>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label={t("close")}
            className="-mt-1.5 -mr-1.5 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full hover:bg-mist"
          >
            <CloseCircle size={26} />
          </button>
        </div>
        <p id={`${id}-text`} className="font-medium text-ink-soft">
          {sentTo === null ? t("text") : t("sent", { phone: sentTo })}
        </p>
        <div className="space-y-1.5">
          <label htmlFor={`${id}-field`} className="block text-sm font-extrabold">
            {sentTo === null ? t("phone") : t("code")}
          </label>
          {sentTo === null ? (
            <input
              key="phone"
              {...field}
              type="tel"
              autoComplete="tel"
              placeholder="+994 50 123 45 67"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              autoFocus
            />
          ) : (
            <input
              key="code"
              {...field}
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={8}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              autoFocus
            />
          )}
          <p id={`${id}-problem`} aria-live="polite" className="text-sm font-bold text-danger">
            {problem && t(problem)}
          </p>
        </div>
        <button type="submit" disabled={busy} className="btn btn-sun w-full">
          {busy ? t("wait") : sentTo === null ? t("send") : t("enter")}
        </button>
        {sentTo !== null && (
          <div className="flex flex-wrap justify-between gap-2 text-sm font-extrabold">
            <button type="button" onClick={changePhone} disabled={busy} className="min-h-11 cursor-pointer underline">
              {t("changePhone")}
            </button>
            <button
              type="button"
              onClick={() => run("phoneInvalid", async () => {
                await sendCode(sentTo);
                setResent(true);
              })}
              disabled={busy || resendIn > 0}
              className="min-h-11 cursor-pointer underline disabled:cursor-not-allowed disabled:text-ink-soft disabled:no-underline"
            >
              {resendIn > 0 ? t("resendIn", { seconds: resendIn }) : t("resend")}
            </button>
            <p role="status" className="w-full text-ink-soft">
              {resent && t("resent")}
            </p>
          </div>
        )}
      </form>
    </dialog>
  );
}

export function SignInDialog() {
  return useSignInRequest() ? <SignIn /> : null;
}
