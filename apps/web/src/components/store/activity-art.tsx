import { Gift, MessageQuestion, Note, People, Star1, TaskSquare, VideoPlay, type Icon } from "iconsax-reactjs";
import type { ReactNode } from "react";

import { StoreImage } from "@/components/store/store-image";
import type { Accent, EventKind, GiveawayKind } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type ArtKind = EventKind | GiveawayKind | "QUEST" | "NEWS";

const icons: Record<ArtKind, Icon> = {
  MEETUP: People,
  FESTIVAL: Star1,
  SCREENING: VideoPlay,
  GIVEAWAY: Gift,
  CONTEST: MessageQuestion,
  QUEST: TaskSquare,
  NEWS: Note,
};

export function ActivityArt({
  kind,
  accent,
  imageUrl,
  sizes,
  alt = "",
  priority,
  className,
  children,
}: {
  kind: ArtKind;
  accent: Accent;
  imageUrl: string | null;
  sizes: string;
  alt?: string;
  priority?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const ArtIcon = icons[kind];
  return (
    <div className={cn(`tint-${accent} tint-field relative overflow-hidden`, className)}>
      <span aria-hidden className="shade" />
      {imageUrl ? (
        <StoreImage
          src={imageUrl}
          alt={alt}
          fill
          priority={priority}
          sizes={sizes}
          className="object-cover transition-transform duration-500 ease-pop group-hover:scale-105"
        />
      ) : (
        <span aria-hidden className="absolute inset-0 grid place-items-center">
          <ArtIcon
            variant="Bulk"
            className="size-2/5 max-h-40 transition-transform duration-500 ease-pop group-hover:scale-110 group-hover:-rotate-6"
          />
        </span>
      )}
      <span aria-hidden className="shine" />
      {children}
    </div>
  );
}
