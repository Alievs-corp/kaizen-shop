"use client";

import { Copy, Eye, TickCircle } from "iconsax-reactjs";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { setCartOffers } from "@/components/store/cart-store";
import { endSession } from "@/components/store/session-store";
import { PanelAlert } from "@/components/store/status-panel";
import { TransitionLink } from "@/components/store/transition-link";
import { request, statusOf } from "@/lib/backend";

export function CertificateCode({ id, ending, usable }: { id: string; ending: string; usable: boolean }) {
  const t = useTranslations("certificates");
  const locale = useLocale();
  const [code, setCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [copy, setCopy] = useState<"copied" | "copyFailed" | null>(null);

  async function show() {
    setBusy(true);
    setFailed(false);
    try {
      setCode((await request<{ code: string }>(`/api/backend/me/certificates/${id}/code`, { locale })).code);
    } catch (error) {
      if (statusOf(error) === 401) endSession();
      else setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  async function copyCode(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopy("copied");
    } catch {
      setCopy("copyFailed");
    }
  }

  if (code === null) {
    return (
      <div className="space-y-3">
        <button
          type="button"
          onClick={show}
          disabled={busy}
          aria-label={t("showNamed", { ending })}
          className="chip min-h-11 cursor-pointer"
        >
          <Eye size={20} />
          {busy ? t("wait") : t("show")}
        </button>
        {failed && <PanelAlert>{t("codeFailed")}</PanelAlert>}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p
        translate="no"
        className="rounded-cel border-2 border-ink bg-mist px-4 py-3 text-center text-xl font-extrabold break-words select-all"
      >
        {code}
      </p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => copyCode(code)} className="chip min-h-11 cursor-pointer">
          {copy === "copied" ? <TickCircle size={20} variant="Bold" /> : <Copy size={20} />}
          {t("copy")}
        </button>
        {usable && (
          <TransitionLink
            href="/cart"
            transitionLabel="カート"
            onClick={() => setCartOffers({ certificateCode: code })}
            className="chip min-h-11"
          >
            {t("use")}
          </TransitionLink>
        )}
      </div>
      <p role="status" className="text-sm font-extrabold empty:hidden">
        {copy && t(copy)}
      </p>
    </div>
  );
}
