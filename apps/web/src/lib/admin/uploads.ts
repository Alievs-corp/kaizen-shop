import type { Role } from "@/lib/api/types";

import { imageTypes, maxImageBytes } from "@/lib/media";

import { isAdminApiError } from "./api/errors";
import { inactiveSellerText } from "./seller-area";

export { imageTypes, maxImageBytes };

export function rejectImage(file: { name: string; type: string; size: number }): string | null {
  if (!imageTypes.includes(file.type)) return `${file.name}: yalnız JPEG, PNG və WebP qəbul olunur.`;
  if (file.size > maxImageBytes) return `${file.name}: fayl 8 MB-dan böyükdür.`;
  if (file.size === 0) return `${file.name}: fayl boşdur.`;
  return null;
}

export function uploadAddress(role: Role): string {
  return role === "SELLER" ? "seller/media/images" : "admin/media/images";
}

export function describeUploadError(name: string, error: unknown, role: Role): string {
  const status = isAdminApiError(error) ? error.status : -1;
  if (status === 403 && role === "SELLER") return `${name}: ${inactiveSellerText}`;
  if (status === 403) return `${name}: şəkil yükləmək üçün icazəniz yoxdur. Administratora bildirin.`;
  if (status === 413) return `${name}: şəkil çox böyükdür. 8 MB və 24 meqapikseldən kiçik şəkil seçin.`;
  if (status === 415) return `${name}: yalnız JPEG, PNG və WebP qəbul olunur.`;
  if (status === 400) return `${name}: şəkil oxunmadı, fayl zədələnmiş ola bilər.`;
  if (status === 503) return `${name}: şəkil anbarı əlçatan deyil. Administratora bildirin.`;
  return `${name}: yüklənmədi. Yenidən cəhd edin.`;
}
