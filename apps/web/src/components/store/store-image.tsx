"use client";

import Image, { type ImageProps } from "next/image";

import { imageVariant, isUploadedImage } from "@/lib/media";

function loadVariant({ src, width }: { src: string; width: number }) {
  return imageVariant(src, width);
}

export function StoreImage({ src, alt, ...props }: Omit<ImageProps, "src" | "loader"> & { src: string }) {
  if (isUploadedImage(src)) return <Image {...props} src={src} alt={alt} loader={loadVariant} />;
  return <Image {...props} src={src} alt={alt} unoptimized={!src.startsWith("/")} />;
}
