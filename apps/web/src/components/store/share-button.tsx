"use client";

import { Share, TickCircle } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

type State = "idle" | "copied" | "failed";

export function ShareButton({ title, path }: { title: string; path?: string }) {
  const t = useTranslations("product");
  const [state, setState] = useState<State>("idle");
  const reset = useRef(0);

  function show(next: State) {
    setState(next);
    window.clearTimeout(reset.current);
    reset.current = window.setTimeout(() => setState("idle"), 3500);
  }

  async function share() {
    const url = window.location.origin + (path ?? window.location.pathname);
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      show("copied");
    } catch {
      show("failed");
    }
  }

  const outcome = state === "idle" ? "" : state === "copied" ? t("linkCopied") : t("linkFailed");

  return (
    <div className="flex-1">
      <button type="button" onClick={share} className="btn btn-paper w-full">
        {state === "copied" ? <TickCircle size={22} variant="Bold" /> : <Share size={22} />}
        {t("share")}
      </button>
      <p role="status" className="mt-3 text-center text-sm font-extrabold empty:hidden">
        {outcome}
      </p>
    </div>
  );
}
