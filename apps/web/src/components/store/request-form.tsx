"use client";

import { Send2 } from "iconsax-reactjs";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState, type FormEvent } from "react";

import { askToSignIn, useSession } from "@/components/store/session-store";
import { TransitionLink } from "@/components/store/transition-link";
import type { ProductRequest } from "@/lib/api/types";
import { request, RequestError } from "@/lib/backend";
import { checkRequest, maxRequestName, type RequestErrors } from "@/lib/wishlist";

type Problem = "declined" | "requestLimit" | "sendFailed";

function problemOf(status: number): Problem {
  if (status === 409) return "declined";
  return status === 429 ? "requestLimit" : "sendFailed";
}

export function RequestForm({ suggestion, onSent }: { suggestion: string; onSent: () => void }) {
  const t = useTranslations("wishlist");
  const locale = useLocale();
  const user = useSession();
  const id = useId();
  const [name, setName] = useState(suggestion);
  const [link, setLink] = useState("");
  const [errors, setErrors] = useState<RequestErrors>({});
  const [problem, setProblem] = useState<Problem | null>(null);
  const [sent, setSent] = useState<ProductRequest | null>(null);
  const [busy, setBusy] = useState(false);

  async function send(body: { name: string; link: string | null }) {
    setBusy(true);
    try {
      setSent(await request<ProductRequest>("/api/backend/wishlist/requests", { method: "POST", body, locale }));
      setName("");
      setLink("");
      onSent();
    } catch (error) {
      const { status, fields } = error instanceof RequestError ? error : new RequestError(0);
      if (status === 401) askToSignIn(() => void send(body));
      else if (fields.name || fields.link) {
        setErrors({ ...(fields.name && { name: "nameMissing" }), ...(fields.link && { link: "linkInvalid" }) });
      } else setProblem(problemOf(status));
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const checked = checkRequest(name, link);
    setErrors(checked.errors);
    setProblem(null);
    setSent(null);
    if (Object.keys(checked.errors).length > 0) return;
    if (user === null) askToSignIn(() => void send(checked.body));
    else void send(checked.body);
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor={`${id}-name`} className="block text-sm font-extrabold">
          {t("name")}
        </label>
        <input
          id={`${id}-name`}
          className="field text-ink aria-invalid:border-danger"
          value={name}
          maxLength={maxRequestName}
          placeholder={t("namePlaceholder")}
          onChange={(event) => setName(event.target.value)}
          aria-invalid={Boolean(errors.name)}
          aria-describedby={`${id}-name-error`}
        />
        <p id={`${id}-name-error`} role="alert" className="text-sm font-bold text-danger">
          {errors.name && t(errors.name)}
        </p>
      </div>
      <div className="space-y-1.5">
        <label htmlFor={`${id}-link`} className="block text-sm font-extrabold">
          {t("link")}
        </label>
        <input
          id={`${id}-link`}
          className="field text-ink aria-invalid:border-danger"
          inputMode="url"
          autoComplete="off"
          value={link}
          placeholder="https://"
          onChange={(event) => setLink(event.target.value)}
          aria-invalid={Boolean(errors.link)}
          aria-describedby={`${id}-link-error`}
        />
        <p id={`${id}-link-error`} role="alert" className="text-sm font-bold text-danger">
          {errors.link && t(errors.link)}
        </p>
      </div>
      <button type="submit" disabled={busy} className="btn btn-sun w-full">
        <Send2 size={20} />
        {busy ? t("sending") : t("send")}
      </button>
      <div aria-live="polite" className="space-y-2 font-bold">
        {problem && <p className="text-danger">{t(problem)}</p>}
        {sent && <p>{t(`sent.${sent.status}`, { name: sent.name })}</p>}
        {sent?.product?.active && (
          <TransitionLink href={`/product/${sent.product.slug}`} className="inline-flex min-h-11 items-center underline">
            {sent.product.name}
          </TransitionLink>
        )}
      </div>
    </form>
  );
}
