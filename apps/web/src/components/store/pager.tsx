import { ArrowLeft2, ArrowRight2 } from "iconsax-reactjs";
import { useTranslations } from "next-intl";

import { Link } from "@/i18n/navigation";

export function Pager({ page, total, href }: { page: number; total: number; href: (page: number) => string }) {
  const t = useTranslations("catalog");
  if (total <= 1 || page >= total) return null;

  return (
    <nav aria-label={t("page", { page: page + 1, total })} className="mt-10 flex items-center justify-center gap-4">
      {page > 0 && (
        <Link href={href(page - 1)} className="chip min-h-11">
          <ArrowLeft2 size={18} />
          {t("previous")}
        </Link>
      )}
      <span className="text-sm font-bold">{t("page", { page: page + 1, total })}</span>
      {page + 1 < total && (
        <Link href={href(page + 1)} className="chip min-h-11">
          {t("next")}
          <ArrowRight2 size={18} />
        </Link>
      )}
    </nav>
  );
}
