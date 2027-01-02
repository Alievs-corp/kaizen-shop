"use client";

import { CloseCircle, Eye, EyeSlash } from "iconsax-reactjs";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";

import { syncFavourites } from "@/components/store/favourites-store";
import { cancelSignIn, completeSignIn, useSignInRequest } from "@/components/store/session-store";
import { useRouter } from "@/i18n/navigation";
import type { User } from "@/lib/api/types";
import { request, statusOf } from "@/lib/backend";
import { checkCredentials, normalizeEmail, type CredentialProblem, type SignInMode } from "@/lib/credentials";

type Problem = CredentialProblem | "emailTaken" | "rejected" | "blocked" | "tooMany" | "failed";

const emailProblems: readonly Problem[] = ["emailInvalid", "emailTaken", "rejected"];
const passwordProblems: readonly Problem[] = ["passwordMissing", "passwordInvalid", "rejected"];

function problemOf(error: unknown, mode: SignInMode): Problem {
  const status = statusOf(error);
  if (status === 429) return "tooMany";
  if (status === 403) return "blocked";
  if (mode === "login") return status === 400 || status === 401 ? "rejected" : "failed";
  if (status === 409) return "emailTaken";
  return status === 400 ? "passwordInvalid" : "failed";
}

function SignIn() {
  const t = useTranslations("signIn");
  const locale = useLocale();
  const router = useRouter();
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const emailField = useRef<HTMLInputElement>(null);
  const passwordField = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<SignInMode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const registering = mode === "register";

  useEffect(() => {
    const node = dialog.current;
    if (!node || node.open) return;
    node.showModal();
    emailField.current?.focus();
  }, []);

  function refuse(next: Problem) {
    setProblem(next);
    if (emailProblems.includes(next)) emailField.current?.focus();
    else if (passwordProblems.includes(next)) passwordField.current?.focus();
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const found = checkCredentials(mode, email, password);
    if (found) return refuse(found);
    setBusy(true);
    setProblem(null);
    try {
      const user = await request<User>(`/api/session/${mode}`, {
        method: "POST",
        body: { email: normalizeEmail(email), password },
        locale,
      });
      dialog.current?.close();
      completeSignIn(user);
      void syncFavourites();
      router.refresh();
    } catch (error) {
      refuse(problemOf(error, mode));
    } finally {
      setBusy(false);
    }
  }

  function changeMode() {
    setMode(registering ? "login" : "register");
    setProblem(null);
    emailField.current?.focus();
  }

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
            {t(registering ? "registerTitle" : "title")}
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
        <p className="font-medium text-ink-soft">{t(registering ? "registerText" : "text")}</p>
        <div className="space-y-1.5">
          <label htmlFor={`${id}-email`} className="block text-sm font-extrabold">
            {t("email")}
          </label>
          <input
            ref={emailField}
            id={`${id}-email`}
            className="field aria-invalid:border-danger"
            type="email"
            name="email"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={254}
            placeholder="ad@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={problem !== null && emailProblems.includes(problem)}
            aria-describedby={`${id}-problem`}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${id}-password`} className="block text-sm font-extrabold">
            {t("password")}
          </label>
          <div className="relative">
            <input
              ref={passwordField}
              id={`${id}-password`}
              className="field pr-14 aria-invalid:border-danger"
              type={visible ? "text" : "password"}
              name="password"
              autoComplete={registering ? "new-password" : "current-password"}
              autoCapitalize="none"
              spellCheck={false}
              maxLength={200}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={problem !== null && passwordProblems.includes(problem)}
              aria-describedby={`${registering ? `${id}-hint ` : ""}${id}-problem`}
            />
            <button
              type="button"
              onClick={() => setVisible(!visible)}
              aria-label={t("showPassword")}
              aria-pressed={visible}
              className="absolute inset-y-0 right-1 my-auto grid size-11 cursor-pointer place-items-center rounded-full"
            >
              {visible ? <EyeSlash size={22} /> : <Eye size={22} />}
            </button>
          </div>
          {registering && (
            <p id={`${id}-hint`} className="text-sm font-medium text-ink-soft">
              {t("passwordHint")}
            </p>
          )}
          <p id={`${id}-problem`} aria-live="polite" className="text-sm font-bold text-danger">
            {problem && t(problem)}
          </p>
        </div>
        <button type="submit" disabled={busy} className="btn btn-sun w-full">
          {t(busy ? "wait" : registering ? "register" : "enter")}
        </button>
        <p className="flex flex-wrap items-center justify-center gap-x-2 text-sm font-medium">
          {t(registering ? "haveAccount" : "noAccount")}
          <button
            type="button"
            onClick={changeMode}
            disabled={busy}
            className="min-h-11 cursor-pointer font-extrabold underline"
          >
            {t(registering ? "enter" : "register")}
          </button>
        </p>
      </form>
    </dialog>
  );
}

export function SignInDialog() {
  return useSignInRequest() ? <SignIn /> : null;
}
