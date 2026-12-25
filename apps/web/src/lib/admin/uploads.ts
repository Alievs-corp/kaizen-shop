import { isAdminApiError } from "./api/errors";

export const imageTypes = ["image/jpeg", "image/png", "image/webp"];

export const maxImageBytes = 8 * 1024 * 1024;

export function rejectImage(file: { name: string; type: string; size: number }): string | null {
  if (!imageTypes.includes(file.type)) return `${file.name}: yalnız JPEG, PNG və WebP qəbul olunur.`;
  if (file.size > maxImageBytes) return `${file.name}: fayl 8 MB-dan böyükdür.`;
  if (file.size === 0) return `${file.name}: fayl boşdur.`;
  return null;
}

export function describeUploadError(name: string, error: unknown): string {
  const status = isAdminApiError(error) ? error.status : -1;
  if (status === 413) return `${name}: şəkil çox böyükdür. 8 MB və 24 meqapikseldən kiçik şəkil seçin.`;
  if (status === 415) return `${name}: yalnız JPEG, PNG və WebP qəbul olunur.`;
  if (status === 400) return `${name}: şəkil oxunmadı, fayl zədələnmiş ola bilər.`;
  if (status === 503) return `${name}: şəkil anbarı əlçatan deyil. Administratora bildirin.`;
  return `${name}: yüklənmədi. Yenidən cəhd edin.`;
}
