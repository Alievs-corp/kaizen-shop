import { useFormatter, useTranslations } from "next-intl";

import { Stars } from "@/components/store/stars";
import { StoreImage } from "@/components/store/store-image";
import type { ReviewReply } from "@/lib/api/types";

export function ReviewBody({
  rating,
  text,
  photos,
  reply,
  createdAt,
}: {
  rating: number;
  text: string;
  photos: string[];
  reply: ReviewReply | null;
  createdAt: string;
}) {
  const t = useTranslations("reviews");
  const format = useFormatter();
  const day = format.dateTime(new Date(createdAt), { day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <div className="space-y-3">
      <p className="flex flex-wrap items-center gap-3">
        <Stars rating={rating} />
        <time dateTime={createdAt} className="text-sm font-bold text-ink-soft">
          {day}
        </time>
      </p>
      {text && <p className="leading-relaxed font-medium break-words whitespace-pre-line">{text}</p>}
      {photos.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {photos.map((photo, index) => (
            <li key={photo}>
              <a
                href={photo}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={t("openPhoto", { number: index + 1 })}
                className="relative block size-20 overflow-hidden rounded-xl border-2 border-ink bg-mist sm:size-24"
              >
                <StoreImage src={photo} alt="" fill sizes="6rem" className="object-cover" />
              </a>
            </li>
          ))}
        </ul>
      )}
      {reply && (
        <div className="rounded-cel border-2 border-ink bg-mist p-4">
          <p className="mb-1 text-sm font-extrabold">{t("reply")}</p>
          <p className="font-medium break-words whitespace-pre-line">{reply.text}</p>
        </div>
      )}
    </div>
  );
}
