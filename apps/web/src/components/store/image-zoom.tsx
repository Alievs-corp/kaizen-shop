"use client";

import { ArrowLeft2, ArrowRight2, CloseCircle, SearchZoomIn1, SearchZoomOut1 } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";

import { StoreImage } from "@/components/store/store-image";
import { cn } from "@/lib/utils";

const control =
  "grid size-12 cursor-pointer place-items-center rounded-full border-2 border-ink bg-paper hover:bg-sun disabled:cursor-default disabled:opacity-30";

export function ImageZoom({
  images,
  alt,
  index,
  onIndexChange,
  onClose,
}: {
  images: string[];
  alt: string;
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const t = useTranslations("product");
  const dialog = useRef<HTMLDialogElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const focus = useRef({ x: 0.5, y: 0.5 });
  const [zoomed, setZoomed] = useState(false);
  const current = images[index];

  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) node.showModal();
  }, []);

  useLayoutEffect(() => {
    const node = stage.current;
    if (!node || !zoomed) return;
    node.scrollLeft = node.scrollWidth * focus.current.x - node.clientWidth / 2;
    node.scrollTop = node.scrollHeight * focus.current.y - node.clientHeight / 2;
  }, [zoomed, index]);

  function move(step: number) {
    const next = index + step;
    if (next < 0 || next >= images.length) return;
    setZoomed(false);
    onIndexChange(next);
  }

  function toggle(event?: MouseEvent<HTMLElement>) {
    const box = stage.current?.getBoundingClientRect();
    focus.current =
      event && box
        ? { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height }
        : { x: 0.5, y: 0.5 };
    setZoomed((value) => !value);
  }

  function onKeyDown(event: KeyboardEvent) {
    if (zoomed) return;
    if (event.key === "ArrowLeft") move(-1);
    if (event.key === "ArrowRight") move(1);
  }

  return (
    <dialog
      ref={dialog}
      aria-label={alt}
      onClose={onClose}
      onKeyDown={onKeyDown}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-paper text-ink open:flex open:flex-col"
    >
      <div className="flex items-center justify-between gap-3 border-b-2 border-ink p-3">
        <p className="truncate font-extrabold" aria-live="polite">
          {alt}
          {images.length > 1 && ` ${index + 1} / ${images.length}`}
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            className={control}
            onClick={() => toggle()}
            aria-pressed={zoomed}
            aria-label={t("zoom")}
          >
            {zoomed ? <SearchZoomOut1 size={22} /> : <SearchZoomIn1 size={22} />}
          </button>
          <button type="button" className={control} onClick={() => dialog.current?.close()} aria-label={t("close")}>
            <CloseCircle size={24} />
          </button>
        </div>
      </div>
      <div ref={stage} className="min-h-0 flex-1 overflow-auto overscroll-contain">
        <div
          onClick={toggle}
          className={cn("relative", zoomed ? "size-[250%] cursor-zoom-out" : "size-full cursor-zoom-in")}
        >
          {current && (
            <StoreImage
              key={current}
              src={current}
              alt={alt}
              fill
              sizes={zoomed ? "250vw" : "100vw"}
              className="object-contain p-4"
            />
          )}
        </div>
      </div>
      {images.length > 1 && (
        <div className="flex justify-center gap-3 border-t-2 border-ink p-3">
          <button
            type="button"
            className={control}
            onClick={() => move(-1)}
            disabled={index === 0}
            aria-label={t("previousImage")}
          >
            <ArrowLeft2 size={22} />
          </button>
          <button
            type="button"
            className={control}
            onClick={() => move(1)}
            disabled={index === images.length - 1}
            aria-label={t("nextImage")}
          >
            <ArrowRight2 size={22} />
          </button>
        </div>
      )}
    </dialog>
  );
}
