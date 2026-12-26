"use client";

import { ArrowLeft2, ArrowRight2 } from "iconsax-reactjs";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState, type ReactNode } from "react";

import { BoxPicture } from "@/components/store/box-picture";
import { BoxReveal } from "@/components/store/box-reveal";
import { useOpenedBoxes } from "@/components/store/opened-boxes-store";
import { askToSignIn } from "@/components/store/session-store";
import { TransitionLink } from "@/components/store/transition-link";
import type { ApiEnvelope, OwnMysteryBox, Page } from "@/lib/api/types";
import { formatDay } from "@/lib/dates";
import { formatPrice } from "@/lib/money";
import { revealedItems } from "@/lib/mystery-boxes";
import { cn } from "@/lib/utils";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "signedOut" }
  | { status: "ready"; boxes: Page<OwnMysteryBox> };

const pageSize = 12;

async function fetchBoxes(page: number, locale: string, signal: AbortSignal): Promise<State> {
  const response = await fetch(`/api/backend/me/mystery-boxes?page=${page}&size=${pageSize}`, {
    headers: { "Accept-Language": locale },
    signal,
  });
  if (response.status === 401) return { status: "signedOut" };
  const envelope = (await response.json()) as ApiEnvelope<Page<OwnMysteryBox>>;
  if (!response.ok || !envelope.success) throw new Error(envelope.message);
  return { status: "ready", boxes: envelope.data };
}

function Notice({ title, text, children }: { title: string; text: string; children: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 py-8 text-center">
      <Image src="/brand/mascot.webp" alt="" width={150} height={304} />
      <p className="display text-4xl text-balance">{title}</p>
      <p className="max-w-sm font-medium text-ink-soft">{text}</p>
      {children}
    </div>
  );
}

function OwnBox({ sale }: { sale: OwnMysteryBox }) {
  const t = useTranslations("myBoxes");
  const opened = useOpenedBoxes().includes(sale.id);
  const items = revealedItems(sale);

  return (
    <li className="rise cel flex flex-col bg-paper sm:flex-row">
      <div
        className={cn(
          `tint-${sale.box.accent} tint-field relative h-44 shrink-0 overflow-hidden rounded-t-2xl sm:h-auto sm:min-h-56 sm:w-52 sm:rounded-l-2xl sm:rounded-tr-none`,
        )}
      >
        <span aria-hidden className="shade" />
        <BoxPicture box={sale.box} sizes="(min-width: 640px) 13rem, 100vw" className="*:max-w-36" />
      </div>
      <div className="flex min-w-0 flex-1 flex-col items-start gap-3 border-ink p-5 max-sm:border-t-2 sm:border-l-2">
        <p
          className={cn(
            "rounded-full border-2 border-ink px-3 py-0.5 text-xs font-extrabold uppercase",
            sale.status === "DELIVERED" ? "bg-mint" : "bg-mist",
          )}
        >
          {t(sale.status === "DELIVERED" ? "delivered" : "sold")}
        </p>
        <h2 className="text-xl leading-snug font-extrabold">{sale.box.name}</h2>
        <p className="text-sm font-bold text-ink-soft">
          {t("bought", { date: formatDay(sale.createdAt) })} · {formatPrice(sale.price)}
        </p>
        {items && opened && (
          <ul className="w-full list-inside list-disc text-sm font-bold">
            {items.map((item, index) => (
              <li key={`${item.productId}-${index}`}>{[item.name, item.variantName].filter(Boolean).join(", ")}</li>
            ))}
          </ul>
        )}
        {items ? (
          <BoxReveal sale={sale} items={items}>
            <button
              type="button"
              aria-label={t(opened ? "againNamed" : "openNamed", { name: sale.box.name })}
              className={cn("btn mt-auto", opened ? "btn-paper" : "btn-sun")}
            >
              {t(opened ? "again" : "open")}
            </button>
          </BoxReveal>
        ) : (
          <p className="font-medium">{t("waiting")}</p>
        )}
      </div>
    </li>
  );
}

export function MyBoxesView() {
  const t = useTranslations("myBoxes");
  const catalog = useTranslations("catalog");
  const locale = useLocale();
  const [state, setState] = useState<State>({ status: "loading" });
  const [request, setRequest] = useState({ page: 0, attempt: 0 });

  useEffect(() => {
    const controller = new AbortController();
    fetchBoxes(request.page, locale, controller.signal)
      .then(setState)
      .catch(() => {
        if (!controller.signal.aborted) setState({ status: "error" });
      });
    return () => controller.abort();
  }, [request, locale]);

  function load(page: number) {
    setState({ status: "loading" });
    setRequest(({ attempt }) => ({ page, attempt: attempt + 1 }));
  }

  if (state.status === "loading") {
    return (
      <div role="status" className="grid gap-6 lg:grid-cols-2">
        <span className="sr-only">{t("loading")}</span>
        {[0, 1].map((index) => (
          <div key={index} className="h-72 animate-pulse rounded-cel bg-mist sm:h-56" />
        ))}
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="font-extrabold">{t("error")}</p>
        <button type="button" onClick={() => load(request.page)} className="btn btn-sun">
          {t("retry")}
        </button>
      </div>
    );
  }

  const toBoxes = (
    <TransitionLink href="/mystery-box" className="btn btn-sun" transitionLabel="ミステリー">
      {t("toBoxes")}
    </TransitionLink>
  );

  if (state.status === "signedOut") {
    return (
      <Notice title={t("signedOut")} text={t("signedOutText")}>
        <button type="button" onClick={() => askToSignIn(() => load(0))} className="btn btn-sun">
          {t("signIn")}
        </button>
      </Notice>
    );
  }

  const { content, page, totalPages } = state.boxes;

  if (content.length === 0) {
    return (
      <Notice title={t("empty")} text={t("emptyText")}>
        {toBoxes}
      </Notice>
    );
  }

  return (
    <>
      <ul className="grid gap-6 lg:grid-cols-2">
        {content.map((sale) => (
          <OwnBox key={sale.id} sale={sale} />
        ))}
      </ul>
      {totalPages > 1 && (
        <nav className="mt-10 flex items-center justify-center gap-4">
          {page > 0 && (
            <button type="button" onClick={() => load(page - 1)} className="chip min-h-11 cursor-pointer">
              <ArrowLeft2 size={18} />
              {catalog("previous")}
            </button>
          )}
          <span className="text-sm font-bold">{catalog("page", { page: page + 1, total: totalPages })}</span>
          {page + 1 < totalPages && (
            <button type="button" onClick={() => load(page + 1)} className="chip min-h-11 cursor-pointer">
              {catalog("next")}
              <ArrowRight2 size={18} />
            </button>
          )}
        </nav>
      )}
    </>
  );
}
