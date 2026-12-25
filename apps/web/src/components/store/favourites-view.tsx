"use client";

import { HeartSlash } from "iconsax-reactjs";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useEffect, useState } from "react";

import { setFavourite, useFavourites } from "@/components/store/favourites-store";
import { ProductCard } from "@/components/store/product-card";
import { TransitionLink } from "@/components/store/transition-link";
import type { ApiEnvelope, Page, ProductSummary } from "@/lib/api/types";
import { maxFavourites } from "@/lib/favourites";

type Loaded = { asked: ReadonlySet<string>; products: ReadonlyMap<string, ProductSummary> };

async function fetchProducts(ids: string[], locale: string, signal: AbortSignal): Promise<Loaded> {
  const response = await fetch(`/api/backend/products?ids=${ids.join(",")}&size=${maxFavourites}`, {
    headers: { "Accept-Language": locale },
    signal,
  });
  const envelope = (await response.json()) as ApiEnvelope<Page<ProductSummary>>;
  if (!response.ok || !envelope.success) throw new Error(envelope.message);
  return {
    asked: new Set(ids),
    products: new Map(envelope.data.content.map((product) => [product.id, product])),
  };
}

function Empty() {
  const t = useTranslations("favourites");
  return (
    <div className="flex flex-col items-center gap-4 py-12 text-center">
      <Image src="/brand/mascot.webp" alt="" width={150} height={304} className="float" />
      <p className="display text-4xl">{t("empty")}</p>
      <p className="max-w-sm font-medium text-ink-soft">{t("emptyText")}</p>
      <TransitionLink href="/catalog" className="btn btn-sun" transitionLabel="カタログ">
        {t("toCatalog")}
      </TransitionLink>
    </div>
  );
}

export function FavouritesView() {
  const t = useTranslations("favourites");
  const locale = useLocale();
  const ids = useFavourites();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const complete = loaded !== null && ids.every((id) => loaded.asked.has(id));

  useEffect(() => {
    if (ids.length === 0 || complete) return;
    const controller = new AbortController();
    fetchProducts(ids, locale, controller.signal)
      .then((next) => {
        setLoaded(next);
        setFailed(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [ids, complete, locale, attempt]);

  if (ids.length === 0) return <Empty />;

  if (failed && !complete) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center" role="alert">
        <p className="font-extrabold">{t("error")}</p>
        <button type="button" onClick={() => setAttempt((value) => value + 1)} className="btn btn-sun">
          {t("retry")}
        </button>
      </div>
    );
  }

  if (!loaded) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4" aria-busy="true">
        {ids.slice(0, 8).map((id) => (
          <div key={id} className="aspect-3/5 animate-pulse rounded-cel bg-mist" />
        ))}
      </div>
    );
  }

  const products = ids.flatMap((id) => loaded.products.get(id) ?? []);
  const missing = ids.filter((id) => loaded.asked.has(id) && !loaded.products.has(id));

  return (
    <div className="space-y-6">
      {missing.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-cel border-2 border-ink bg-mist p-4">
          <p className="font-bold">{t("missing", { count: missing.length })}</p>
          <button
            type="button"
            onClick={() => missing.forEach((id) => setFavourite(id, false))}
            className="chip cursor-pointer"
          >
            {t("clearMissing")}
          </button>
        </div>
      )}
      <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
        {products.map((product, index) => (
          <li key={product.id} className="flex flex-col gap-2">
            <div className="flex-1">
              <ProductCard product={product} index={index} priority={index < 4} />
            </div>
            <button
              type="button"
              onClick={() => setFavourite(product.id, false)}
              aria-label={t("removeNamed", { name: product.name })}
              className="chip min-h-11 cursor-pointer justify-center"
            >
              <HeartSlash size={18} />
              {t("remove")}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
