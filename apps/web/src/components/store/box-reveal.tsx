"use client";

import { CloseCircle } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { Dialog } from "radix-ui";
import { useEffect, useRef, type ReactNode } from "react";

import { BoxOpening, useBoxOpening } from "@/components/motion/box-opening";
import { BoxArt } from "@/components/store/box-art";
import { markBoxOpened } from "@/components/store/opened-boxes-store";
import { SpeedLines } from "@/components/store/speed-lines";
import { StoreImage } from "@/components/store/store-image";
import type { OwnMysteryBox, RevealedItem } from "@/lib/api/types";
import { cn } from "@/lib/utils";

function Stage({ sale, items }: { sale: OwnMysteryBox; items: RevealedItem[] }) {
  const t = useTranslations("myBoxes");
  const { phase, animated, skip, replay } = useBoxOpening();
  const heading = useRef<HTMLHeadingElement>(null);
  const skipButton = useRef<HTMLButtonElement>(null);
  const open = phase === "open";

  useEffect(() => {
    if (!open) {
      skipButton.current?.focus({ preventScroll: true });
      return;
    }
    heading.current?.focus({ preventScroll: true });
    markBoxOpened(sale.id);
  }, [open, sale.id]);

  return (
    <>
      <div className="relative flex flex-1 flex-col items-center px-4 pt-14 pb-8">
        <BoxOpening
          opening={{ phase, animated }}
          box={<BoxArt field={sale.box.accent} open={open} className="w-36 sm:w-48" />}
        >
          <h3
            ref={heading}
            tabIndex={-1}
            className="display mt-6 mb-6 text-center text-4xl text-balance outline-none sm:text-6xl"
          >
            {t("contents", { count: items.length })}
          </h3>
          <ul className="mx-auto flex max-w-5xl flex-wrap justify-center gap-3 sm:gap-5">
            {items.map((item, index) => (
              <li
                key={`${item.productId}-${item.variantName}-${index}`}
                data-flight
                className="cel w-[calc(50%-0.375rem)] max-w-52 overflow-hidden bg-paper text-ink sm:w-52"
              >
                <span className="relative block aspect-4/3 bg-mist sm:aspect-square">
                  {item.imageUrl && (
                    <StoreImage src={item.imageUrl} alt="" fill sizes="13rem" className="object-contain p-3" />
                  )}
                </span>
                <span className="block border-t-2 border-ink p-3">
                  <span className="block text-sm leading-snug font-extrabold sm:text-base">{item.name}</span>
                  {item.variantName && <span className="text-sm font-bold text-ink-soft">{item.variantName}</span>}
                </span>
              </li>
            ))}
          </ul>
        </BoxOpening>
      </div>
      <p role="status" className="sr-only">
        {open ? "" : t("opening")}
      </p>
      <div className="sticky bottom-0 flex flex-wrap justify-center gap-3 border-t-2 border-ink bg-paper p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {open ? (
          <>
            {animated && (
              <button type="button" onClick={replay} className="btn btn-paper">
                {t("again")}
              </button>
            )}
            <Dialog.Close className="btn btn-sun">{t("close")}</Dialog.Close>
          </>
        ) : (
          <button ref={skipButton} type="button" onClick={skip} className="btn btn-paper">
            {t("skip")}
          </button>
        )}
      </div>
    </>
  );
}

export function BoxReveal({
  sale,
  items,
  children,
}: {
  sale: OwnMysteryBox;
  items: RevealedItem[];
  children: ReactNode;
}) {
  const t = useTranslations("myBoxes");
  return (
    <Dialog.Root>
      <Dialog.Trigger asChild>{children}</Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => event.preventDefault()}
          className={cn(`tint-${sale.box.accent} tint-field fixed inset-0 z-60 overflow-x-hidden overflow-y-auto`)}
        >
          <SpeedLines className="fixed inset-0 h-full w-full text-(--tint-deep)" />
          <div className="relative flex min-h-dvh flex-col">
            <div className="flex items-center justify-between gap-4 p-4">
              <Dialog.Title className="display text-2xl sm:text-3xl">{sale.box.name}</Dialog.Title>
              <Dialog.Close
                aria-label={t("close")}
                className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full border-2 border-ink bg-paper text-ink"
              >
                <CloseCircle size={22} />
              </Dialog.Close>
            </div>
            <Stage sale={sale} items={items} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
