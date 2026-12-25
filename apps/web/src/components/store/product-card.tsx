import { ArrowRight, Star1 } from "iconsax-reactjs";
import { useTranslations } from "next-intl";

import { Tilt } from "@/components/motion/tilt";
import { StoreImage } from "@/components/store/store-image";
import { TransitionLink } from "@/components/store/transition-link";
import type { Accent, ProductSummary } from "@/lib/api/types";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

const accents: Accent[] = ["cobalt", "sakura", "sun", "mint"];

export function accentFor(value: string): Accent {
  let hash = 0;
  for (const char of value) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return accents[hash % accents.length] ?? "cobalt";
}

export function ProductCard({
  product,
  accent,
  index = 0,
  priority,
}: {
  product: ProductSummary;
  accent?: Accent;
  index?: number;
  priority?: boolean;
}) {
  const t = useTranslations("product");
  const tint = accent ?? accentFor(product.category.slug);
  const soldOut = product.stockStatus === "OUT_OF_STOCK";

  return (
    <article className="reveal h-full" style={{ ["--i" as string]: index % 4 }}>
      <Tilt className="h-full">
        <TransitionLink
          href={`/product/${product.slug}`}
          className="group flex h-full flex-col overflow-hidden rounded-cel border-2 border-ink bg-paper transition-shadow duration-200 hover:shadow-cel-lg"
        >
          <div className={cn(`tint-${tint} tint-field relative aspect-4/5 overflow-hidden`)}>
            <span aria-hidden className="shade" />
            {product.imageUrl && (
              <StoreImage
                src={product.imageUrl}
                alt={product.name}
                fill
                priority={priority}
                sizes="(min-width: 1280px) 300px, (min-width: 768px) 33vw, 50vw"
                className={cn(
                  "object-contain p-4 transition-transform duration-500 ease-pop group-hover:scale-108 group-hover:-rotate-3",
                  soldOut && "opacity-55 grayscale",
                )}
              />
            )}
            <span aria-hidden className="shine" />
            <div className="absolute top-2.5 left-2.5 flex flex-col items-start gap-1.5 text-[0.6875rem] font-extrabold uppercase">
              {product.isNew && !soldOut && (
                <span className="rounded-full border-2 border-ink bg-sun px-2.5 py-0.5 text-ink">{t("new")}</span>
              )}
              {product.compareAtPrice && !soldOut && (
                <span className="rounded-full border-2 border-ink bg-sakura px-2.5 py-0.5 text-ink">{t("sale")}</span>
              )}
              {soldOut && (
                <span className="rounded-full border-2 border-ink bg-paper px-2.5 py-0.5 text-ink">
                  {t("outOfStock")}
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-1 flex-col gap-1 border-t-2 border-ink p-3 sm:p-4">
            <p className="truncate text-xs font-bold text-ink-soft">
              {product.franchise?.name ?? product.category.name}
            </p>
            <h3 className="line-clamp-2 text-sm leading-snug font-extrabold sm:text-base">{product.name}</h3>
            {product.ratingCount > 0 && (
              <p className="flex items-center gap-1 text-xs font-bold">
                <Star1 size={14} variant="Bold" className="text-sun-deep" />
                {product.rating.toFixed(1)}
                <span className="text-ink-soft">({product.ratingCount})</span>
              </p>
            )}
            <div className="mt-auto flex items-end justify-between gap-2 pt-2">
              <p className="flex flex-wrap items-baseline gap-x-2">
                <span className="display text-2xl sm:text-3xl">{formatPrice(product.price)}</span>
                {product.compareAtPrice && (
                  <s className="text-sm font-bold text-ink-soft">{formatPrice(product.compareAtPrice)}</s>
                )}
              </p>
              <span className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-ink transition-all duration-300 ease-pop group-hover:-rotate-45 group-hover:bg-ink group-hover:text-paper">
                <ArrowRight size={18} />
              </span>
            </div>
          </div>
        </TransitionLink>
      </Tilt>
    </article>
  );
}
