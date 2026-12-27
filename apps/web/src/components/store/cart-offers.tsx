"use client";

import { TickCircle } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";

import { useOwn } from "@/components/store/account-gate";
import { setCartOffers } from "@/components/store/cart-store";
import { askToSignIn, useSession } from "@/components/store/session-store";
import type { CartQuote, LoyaltyProgramme } from "@/lib/api/types";
import {
  bonusNote,
  certificateProblemKey,
  maxCodeLength,
  promoProblemKey,
  readBonusAmount,
  type CartOffers,
} from "@/lib/cart-offers";
import { comparePrices, formatAmount, formatPrice } from "@/lib/money";

function OfferField({
  label,
  stored,
  applied,
  problem,
  busy,
  numeric = false,
  read,
  invalid,
  onApply,
  shortcut,
  children,
}: {
  label: string;
  stored: string;
  applied: string | null;
  problem: string | null;
  busy: boolean;
  numeric?: boolean;
  read: (value: string) => string | null;
  invalid: string;
  onApply: (value: string) => void;
  shortcut?: { label: string; value: string };
  children?: ReactNode;
}) {
  const t = useTranslations("cart");
  const id = useId();
  const [draft, setDraft] = useState(stored);
  const [wrong, setWrong] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const remove = useRef<HTMLButtonElement>(null);
  const acted = useRef(false);
  const isApplied = applied !== null;
  const message = wrong ? invalid : problem;

  useEffect(() => {
    if (!acted.current) return;
    acted.current = false;
    (isApplied ? remove.current : input.current)?.focus();
  }, [isApplied]);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const value = read(draft);
    setWrong(value === null);
    if (value === null) {
      input.current?.focus();
      return;
    }
    acted.current = true;
    onApply(value);
  }

  function applyShortcut(value: string) {
    if (busy) return;
    acted.current = true;
    setDraft(value);
    setWrong(false);
    onApply(value);
  }

  function takeOff() {
    acted.current = true;
    setDraft("");
    onApply("");
  }

  return (
    <div className="space-y-2">
      {isApplied ? (
        <p className="text-sm font-extrabold">{label}</p>
      ) : (
        <label htmlFor={id} className="block text-sm font-extrabold">
          {label}
        </label>
      )}
      <div role="status" className="empty:hidden">
        {isApplied && (
          <div className="rounded-cel border-ink bg-mint flex items-center gap-3 border-2 px-4 py-2">
            <TickCircle size={24} variant="Bold" className="shrink-0" />
            <p className="min-w-0 flex-1 font-extrabold break-words">{applied}</p>
            <button
              ref={remove}
              type="button"
              onClick={takeOff}
              aria-label={t("takeOffNamed", { name: label })}
              className="chip min-h-11 cursor-pointer"
            >
              {t("takeOff")}
            </button>
          </div>
        )}
      </div>
      {!isApplied && (
        <form onSubmit={submit} noValidate className="flex items-center gap-2">
          <input
            ref={input}
            id={id}
            className="field aria-invalid:border-danger min-w-0 flex-1"
            value={draft}
            maxLength={maxCodeLength}
            inputMode={numeric ? "decimal" : "text"}
            autoComplete="off"
            autoCapitalize={numeric ? undefined : "characters"}
            spellCheck={false}
            onChange={(event) => {
              setDraft(event.target.value);
              setWrong(false);
            }}
            aria-invalid={message !== null}
            aria-describedby={message === null ? undefined : `${id}-error`}
          />
          <button type="submit" aria-disabled={busy} className="chip min-h-12 cursor-pointer">
            {busy ? t("wait") : t("apply")}
          </button>
        </form>
      )}
      {message !== null && (
        <p id={`${id}-error`} role="alert" className="text-danger text-sm font-bold">
          {message}
        </p>
      )}
      {children}
      {shortcut && !isApplied && (
        <button
          type="button"
          onClick={() => applyShortcut(shortcut.value)}
          aria-disabled={busy}
          className="chip min-h-11 cursor-pointer"
        >
          {shortcut.label}
        </button>
      )}
    </div>
  );
}

function readCode(value: string): string | null {
  return value.trim() || null;
}

export function CartOffersPanel({
  quote,
  priced,
  offers,
}: {
  quote: CartQuote;
  priced: CartOffers;
  offers: CartOffers;
}) {
  const t = useTranslations("cart");
  const user = useSession();
  const { data: programme } = useOwn<LoyaltyProgramme>("/loyalty");
  const settled = (key: keyof CartOffers) => offers[key] !== "" && offers[key] === priced[key];
  const waiting = (key: keyof CartOffers) => offers[key] !== "" && offers[key] !== priced[key];

  const promo = settled("promoCode") ? quote.promo : null;
  const certificate = settled("certificateCode") ? quote.certificate : null;
  const { bonuses } = quote;
  const spending = bonuses !== null && settled("bonuses") && comparePrices(bonuses.used, "0") > 0;
  const note = bonusNote(quote, settled("bonuses") ? offers.bonuses : "", programme);
  const spendable = bonuses !== null && comparePrices(bonuses.available, "0") > 0;

  return (
    <section className="cel bg-paper space-y-5 p-5 sm:p-6">
      <h2 className="display text-4xl">{t("offersTitle")}</h2>
      <OfferField
        label={t("promoCode")}
        stored={offers.promoCode}
        applied={
          promo && !promo.problem
            ? t("promoApplied", { code: promo.code, amount: formatPrice(promo.discount) })
            : null
        }
        problem={promo?.problem ? t(`promoProblem.${promoProblemKey(promo.problem, Boolean(user))}`) : null}
        busy={waiting("promoCode")}
        read={readCode}
        invalid={t("codeMissing")}
        onApply={(promoCode) => setCartOffers({ promoCode })}
      />
      {bonuses && (spendable || spending) && (
        <OfferField
          label={t("bonuses")}
          stored={offers.bonuses}
          applied={spending ? t("bonusesApplied", { amount: formatAmount(bonuses.used) }) : null}
          problem={null}
          busy={waiting("bonuses")}
          numeric
          read={readBonusAmount}
          invalid={t("bonusInvalid")}
          onApply={(amount) => setCartOffers({ bonuses: amount })}
          shortcut={{
            label: t("useAllBonuses", { amount: formatAmount(bonuses.available) }),
            value: bonuses.available,
          }}
        >
          <p className="text-ink-soft text-sm font-medium">
            {t("bonusBalance", {
              balance: formatAmount(bonuses.balance),
              available: formatAmount(bonuses.available),
            })}
          </p>
        </OfferField>
      )}
      {bonuses && note && (
        <p role="status" className="text-sm font-bold">
          {t(`bonusNote.${note}`, {
            balance: formatAmount(bonuses.balance),
            available: formatAmount(bonuses.available),
            minimum: formatPrice(programme?.minSpendTotal ?? "0"),
          })}
        </p>
      )}
      {user === null && programme?.active && (
        <div className="rounded-cel bg-mist flex flex-wrap items-center justify-between gap-3 p-4">
          <p className="min-w-0 flex-1 basis-48 font-bold">{t("bonusGuest")}</p>
          <button
            type="button"
            onClick={() => askToSignIn(() => undefined)}
            className="chip min-h-11 cursor-pointer"
          >
            {t("signIn")}
          </button>
        </div>
      )}
      <OfferField
        label={t("certificate")}
        stored={offers.certificateCode}
        applied={
          certificate && !certificate.problem
            ? t("certificateApplied", {
                ending: certificate.ending ?? "",
                used: formatPrice(certificate.used),
                balance: formatPrice(certificate.balance),
              })
            : null
        }
        problem={
          certificate?.problem ? t(`certificateProblem.${certificateProblemKey(certificate.problem)}`) : null
        }
        busy={waiting("certificateCode")}
        read={readCode}
        invalid={t("codeMissing")}
        onApply={(certificateCode) => setCartOffers({ certificateCode })}
      />
    </section>
  );
}
