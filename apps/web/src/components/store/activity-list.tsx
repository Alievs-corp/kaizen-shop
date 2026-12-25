import Image from "next/image";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";

import { RetryButton } from "@/components/store/retry-button";

export function ActivityList<Item extends { id: string }>({
  items,
  empty,
  mascot = false,
  action,
  render,
}: {
  items: readonly Item[] | null;
  empty: string;
  mascot?: boolean;
  action?: ReactNode;
  render: (item: Item) => ReactNode;
}) {
  const t = useTranslations("activity");

  if (items === null) {
    return (
      <div role="alert" className="flex flex-col items-center gap-4 py-10 text-center">
        <p className="font-extrabold">{t("loadFailed")}</p>
        <RetryButton label={t("retry")} />
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-cel border-2 border-ink bg-paper px-5 py-10 text-center">
        {mascot && <Image src="/brand/mascot.webp" alt="" width={130} height={264} className="float" />}
        <p className="max-w-md text-lg font-extrabold text-balance">{empty}</p>
        {action}
      </div>
    );
  }

  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((item, index) => (
        <li key={item.id} className="reveal min-w-0" style={{ ["--i" as string]: index % 3 }}>
          {render(item)}
        </li>
      ))}
    </ul>
  );
}
