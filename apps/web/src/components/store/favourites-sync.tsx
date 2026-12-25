"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";

import { showFavouriteNotice, syncFavourites, useFavouriteNotice } from "@/components/store/favourites-store";

const noticeDuration = 5000;

export function FavouritesSync() {
  const t = useTranslations("favourites");
  const notice = useFavouriteNotice();

  useEffect(() => {
    void syncFavourites();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => showFavouriteNotice(null), noticeDuration);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-24 z-50 flex justify-center lg:bottom-8">
      {notice && <p className="rise cel bg-paper px-5 py-3 text-sm font-extrabold">{t(notice)}</p>}
    </div>
  );
}
