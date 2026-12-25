import { Star1 } from "iconsax-reactjs";
import { useTranslations } from "next-intl";

import { ratings } from "@/lib/reviews";
import { cn } from "@/lib/utils";

export function Stars({ rating }: { rating: number }) {
  const t = useTranslations("reviews");
  return (
    <span role="img" aria-label={t("rated", { rating })} className="inline-flex gap-0.5">
      {ratings.map((value) => (
        <Star1
          key={value}
          size={20}
          variant="Bold"
          className={cn(value <= rating ? "text-sun-deep" : "text-mist-deep")}
        />
      ))}
    </span>
  );
}
