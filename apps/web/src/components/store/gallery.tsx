"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";

import { Tilt } from "@/components/motion/tilt";
import { ImageZoom } from "@/components/store/image-zoom";
import { StoreImage } from "@/components/store/store-image";
import type { Accent } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export function Gallery({ images, alt, accent }: { images: string[]; alt: string; accent: Accent }) {
  const t = useTranslations("product");
  const [index, setIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);
  const current = images[index] ?? images[0];

  return (
    <div className="space-y-3">
      <Tilt strength={10}>
        <button
          type="button"
          disabled={!current}
          onClick={() => setZoomOpen(true)}
          aria-label={t("openZoom", { name: alt })}
          className={cn(
            `tint-${accent} tint-field group relative block aspect-square w-full cursor-zoom-in overflow-hidden rounded-cel border-2 border-ink shadow-cel-lg`,
          )}
        >
          <span aria-hidden className="shade" />
          <span aria-hidden className="halftone absolute inset-0 h-1/2 w-1/2 text-paper opacity-40" />
          {current && (
            <StoreImage
              key={current}
              src={current}
              alt={alt}
              fill
              priority
              fetchPriority="high"
              sizes="(min-width: 1024px) 40rem, 100vw"
              className="rise object-contain p-6"
            />
          )}
          <span aria-hidden className="shine" />
        </button>
      </Tilt>
      {images.length > 1 && (
        <div className="flex gap-3 overflow-x-auto py-1">
          {images.map((image, position) => (
            <button
              key={image}
              type="button"
              onClick={() => setIndex(position)}
              aria-current={position === index}
              aria-label={`${alt} ${position + 1}`}
              className="relative size-20 shrink-0 cursor-pointer overflow-hidden rounded-cel border-2 border-ink bg-mist aria-current:bg-sun"
            >
              <StoreImage src={image} alt="" fill sizes="5rem" className="object-contain p-1" />
            </button>
          ))}
        </div>
      )}
      {zoomOpen && (
        <ImageZoom
          images={images}
          alt={alt}
          index={index}
          onIndexChange={setIndex}
          onClose={() => setZoomOpen(false)}
        />
      )}
    </div>
  );
}
