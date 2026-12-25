import { BoxArt } from "@/components/store/box-art";
import { StoreImage } from "@/components/store/store-image";
import type { MysteryBox } from "@/lib/api/types";
import { cn } from "@/lib/utils";

export function BoxPicture({
  box,
  sizes,
  priority,
  className,
}: {
  box: Pick<MysteryBox, "accent" | "imageUrl">;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (box.imageUrl) {
    return (
      <StoreImage
        src={box.imageUrl}
        alt=""
        fill
        priority={priority}
        sizes={sizes}
        className={cn("object-contain p-4", className)}
      />
    );
  }
  return (
    <span className={cn("absolute inset-0 grid place-items-center", className)}>
      <BoxArt field={box.accent} className="w-3/5" />
    </span>
  );
}
