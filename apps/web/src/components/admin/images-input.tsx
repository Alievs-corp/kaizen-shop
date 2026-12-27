"use client";

import { ArrowLeft2, ArrowRight2, GalleryAdd, Refresh2, Trash } from "iconsax-reactjs";
import Image from "next/image";
import { useRef, useState } from "react";

import { useViewer } from "@/components/admin/viewer";
import { Button } from "@/components/ui/button";
import { useUploadImageMutation } from "@/lib/admin/api/media";
import { describeUploadError, imageTypes, rejectImage } from "@/lib/admin/uploads";
import { imageVariant } from "@/lib/media";

export function ImagesInput({
  id,
  value,
  max,
  onAdd,
  onChange,
  onBusyChange,
  describedBy,
}: {
  id: string;
  value: readonly string[];
  max: number;
  onAdd: (url: string) => void;
  onChange: (images: string[]) => void;
  onBusyChange: (busy: boolean) => void;
  describedBy?: string;
}) {
  const { role } = useViewer();
  const [uploadImage] = useUploadImageMutation();
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const input = useRef<HTMLInputElement>(null);
  const free = max - value.length;

  async function upload(files: File[]) {
    const accepted = files.slice(0, free);
    const failures = files.slice(free).map((file) => `${file.name}: ən çox ${max} şəkil ola bilər.`);
    setBusy(true);
    onBusyChange(true);
    setProblems([]);
    for (const file of accepted) {
      const rejection = rejectImage(file);
      if (rejection) {
        failures.push(rejection);
        continue;
      }
      try {
        onAdd((await uploadImage({ file, role }).unwrap()).url);
      } catch (error) {
        failures.push(describeUploadError(file.name, error, role));
      }
    }
    setProblems(failures);
    setBusy(false);
    onBusyChange(false);
  }

  function move(index: number, step: number) {
    const next = [...value];
    const [image] = next.splice(index, 1);
    if (!image) return;
    next.splice(index + step, 0, image);
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-3">
      {value.length > 0 ? (
        <ul className="flex flex-wrap gap-3">
          {value.map((image, index) => (
            <li key={image} className="flex w-28 flex-col gap-1">
              <span className="relative block aspect-square overflow-hidden rounded-md border border-border bg-mist">
                <Image
                  src={imageVariant(image, 320)}
                  alt={`Şəkil ${index + 1}`}
                  fill
                  unoptimized
                  className="object-contain p-1"
                />
              </span>
              <span className="flex justify-between">
                {max > 1 ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Şəkil ${index + 1}: əvvələ çək`}
                    disabled={index === 0 || busy}
                    onClick={() => move(index, -1)}
                  >
                    <ArrowLeft2 />
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="text-destructive"
                  aria-label={`Şəkil ${index + 1}: sil`}
                  disabled={busy}
                  onClick={() => onChange(value.filter((_, position) => position !== index))}
                >
                  <Trash />
                </Button>
                {max > 1 ? (
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`Şəkil ${index + 1}: sona çək`}
                    disabled={index === value.length - 1 || busy}
                    onClick={() => move(index, 1)}
                  >
                    <ArrowRight2 />
                  </Button>
                ) : null}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      <input
        ref={input}
        type="file"
        accept={imageTypes.join(",")}
        multiple={max > 1}
        hidden
        onChange={(event) => {
          const files = [...(event.target.files ?? [])];
          event.target.value = "";
          if (files.length > 0) void upload(files);
        }}
      />
      <Button
        id={id}
        variant="outline"
        className="w-fit"
        aria-label={busy ? "Yüklənir" : "Şəkil yüklə"}
        aria-describedby={describedBy}
        disabled={busy || free <= 0}
        onClick={() => input.current?.click()}
      >
        {busy ? <Refresh2 className="animate-spin" /> : <GalleryAdd />}
        {busy ? "Yüklənir" : "Şəkil yüklə"}
      </Button>
      {problems.length > 0 ? (
        <ul role="alert" className="flex flex-col gap-1 text-xs font-bold text-destructive">
          {problems.map((problem) => (
            <li key={problem} className="break-words">
              {problem}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
