import type { Role } from "@/lib/api/types";

export const adminHome = "/admin";

export const adminLogin = "/admin/login";

export const roleLabels: Record<Role, string> = {
  CUSTOMER: "Müştəri",
  SELLER: "Satıcı",
  STAFF: "Əməkdaş",
  ADMIN: "Administrator",
};

export function isStaffRole(role: Role): boolean {
  return role === "STAFF" || role === "ADMIN";
}

const placeholderOrigin = "http://admin.invalid";

export function safeNextPath(value: string | null | undefined): string {
  if (!value || !value.startsWith(adminHome) || value.includes("\\")) return adminHome;
  const url = new URL(value, placeholderOrigin);
  const inside = url.pathname === adminHome || url.pathname.startsWith(`${adminHome}/`);
  if (url.origin !== placeholderOrigin || !inside || url.pathname === adminLogin) return adminHome;
  return `${url.pathname}${url.search}`;
}

export function loginUrl(from: string): string {
  const next = safeNextPath(from);
  return next === adminHome ? adminLogin : `${adminLogin}?next=${encodeURIComponent(next)}`;
}

export function normalizePhone(value: string): string | null {
  const compact = value.replace(/[\s()-]/g, "");
  const international = compact.startsWith("+");
  const digits = international ? compact.slice(1) : compact;
  if (!/^\d+$/.test(digits)) return null;
  if (international) return digits.length >= 9 && digits.length <= 15 ? `+${digits}` : null;
  if (digits.startsWith("994") && digits.length === 12) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+994${digits.slice(1)}`;
  return digits.length === 9 ? `+994${digits}` : null;
}

export function loginErrorMessage(step: "phone" | "code", status: number): string {
  if (status === 429) return "Çox sayda cəhd edildi. Bir az sonra yenidən yoxlayın.";
  if (status === 403) return "Sorğu rədd edildi. Səhifəni yeniləyib yenidən cəhd edin.";
  if (status === 0 || status >= 500) return "Xidmət hazırda əlçatan deyil. Bir az sonra yenidən cəhd edin.";
  return step === "phone" ? "Telefon nömrəsi qəbul edilmədi." : "Kod yanlışdır və ya vaxtı bitib.";
}
