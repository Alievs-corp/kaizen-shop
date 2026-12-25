"use client";

import { Heart } from "iconsax-reactjs";
import { useTranslations } from "next-intl";

import { setFavourite, useFavourites } from "@/components/store/favourites-store";
import { TransitionLink } from "@/components/store/transition-link";
import { cn } from "@/lib/utils";

export function FavouriteButton({ productId }: { productId: string }) {
  const t = useTranslations("favourites");
  const saved = useFavourites().includes(productId);

  return (
    <>
      <button
        type="button"
        onClick={() => setFavourite(productId, !saved)}
        aria-pressed={saved}
        className="btn btn-paper flex-1"
      >
        <Heart
          key={String(saved)}
          size={22}
          variant={saved ? "Bold" : "Linear"}
          className={cn(saved && "pop text-sakura")}
        />
        {t("save")}
      </button>
      {saved && (
        <TransitionLink
          href="/favourites"
          className="order-last w-full text-center text-sm font-extrabold underline underline-offset-4"
          transitionLabel="お気に入り"
        >
          {t("open")}
        </TransitionLink>
      )}
    </>
  );
}
