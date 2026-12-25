export const imageTypes = ["image/jpeg", "image/png", "image/webp"];

export const maxImageBytes = 8 * 1024 * 1024;

export const mediaWidths = [320, 640, 1280] as const;

const uploadedImage = /^(.+\/images\/[0-9a-f-]{36}\/)1280\.webp$/;

export function isUploadedImage(src: string): boolean {
  return uploadedImage.test(src);
}

export function imageVariant(src: string, width: number): string {
  const folder = uploadedImage.exec(src)?.[1];
  if (!folder) return src;
  const best = mediaWidths.find((candidate) => candidate >= width) ?? 1280;
  return `${folder}${best}.webp`;
}
