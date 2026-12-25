"use client";

import { GalleryAdd, Trash } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { StoreImage } from "@/components/store/store-image";
import type { ReviewPhoto } from "@/lib/api/types";
import { request, statusOf } from "@/lib/backend";
import { imageTypes } from "@/lib/media";
import { checkPhoto, maxReviewPhotos, photoProblem } from "@/lib/reviews";

const uploadTimeout = 60_000;

function uploadPhoto(file: File) {
  const body = new FormData();
  body.append("file", file);
  return request<ReviewPhoto>("/api/backend/reviews/photos", { method: "POST", body, timeout: uploadTimeout });
}

export function ReviewPhotosInput({
  photos,
  busy,
  onAdd,
  onRemove,
  onBusyChange,
  onSignedOut,
}: {
  photos: ReviewPhoto[];
  busy: boolean;
  onAdd: (photo: ReviewPhoto) => void;
  onRemove: (id: string) => void;
  onBusyChange: (busy: boolean) => void;
  onSignedOut: (retry: () => void) => void;
}) {
  const t = useTranslations("reviews");
  const input = useRef<HTMLInputElement>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const free = maxReviewPhotos - photos.length;

  async function upload(files: File[]) {
    const found = files.length > free ? [t("photoCount", { max: maxReviewPhotos })] : [];
    const accepted = files.slice(0, free);
    setProblems([]);
    onBusyChange(true);
    for (const [index, file] of accepted.entries()) {
      const rejected = checkPhoto(file);
      if (rejected) {
        found.push(t(rejected, { name: file.name }));
        continue;
      }
      try {
        onAdd(await uploadPhoto(file));
      } catch (error) {
        if (statusOf(error) === 401) {
          onSignedOut(() => void upload(accepted.slice(index)));
          break;
        }
        found.push(t(photoProblem(statusOf(error)), { name: file.name }));
      }
    }
    setProblems(found);
    onBusyChange(false);
  }

  return (
    <div className="space-y-2">
      <p className="text-sm font-extrabold">{t("photos", { count: photos.length, max: maxReviewPhotos })}</p>
      <ul className="flex flex-wrap gap-2">
        {photos.map((photo, index) => (
          <li key={photo.id} className="relative size-20 overflow-hidden rounded-xl border-2 border-ink bg-mist">
            <StoreImage src={photo.url} alt={t("photo", { number: index + 1 })} fill sizes="5rem" className="object-cover" />
            <button
              type="button"
              onClick={() => onRemove(photo.id)}
              disabled={busy}
              aria-label={t("removePhoto", { number: index + 1 })}
              className="absolute right-0 bottom-0 grid size-11 cursor-pointer place-items-end p-1"
            >
              <span className="grid size-7 place-items-center rounded-full border-2 border-ink bg-paper">
                <Trash size={14} />
              </span>
            </button>
          </li>
        ))}
        {free > 0 && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              disabled={busy}
              aria-label={t("addPhoto")}
              className="grid size-20 cursor-pointer place-items-center rounded-xl border-2 border-dashed border-ink bg-paper hover:bg-mist disabled:animate-pulse"
            >
              <GalleryAdd size={26} />
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        accept={imageTypes.join(",")}
        multiple
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          if (files.length > 0) void upload(files);
        }}
      />
      <p className="text-sm font-medium text-ink-soft">{t("photoHint")}</p>
      <ul role="alert" className="text-sm font-bold text-danger">
        {problems.map((problem) => (
          <li key={problem} className="break-words">
            {problem}
          </li>
        ))}
      </ul>
    </div>
  );
}
