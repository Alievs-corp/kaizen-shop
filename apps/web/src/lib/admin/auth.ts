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

export function canEnterPanel(role: Role): boolean {
  return role === "SELLER" || isStaffRole(role);
}

export const sellerArea = "/admin/seller";

export function isSellerPath(pathname: string): boolean {
  return pathname === sellerArea || pathname.startsWith(`${sellerArea}/`);
}

export function homeFor(role: Role): string {
  return role === "SELLER" ? `${sellerArea}/products` : adminHome;
}

export function landingPath(role: Role, next: string): string {
  const [pathname = next] = next.split("?");
  return isSellerPath(pathname) === (role === "SELLER") ? next : homeFor(role);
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

export function loginErrorMessage(step: "phone" | "code", status: number): string {
  if (status === 429) return "Çox sayda cəhd edildi. Bir az sonra yenidən yoxlayın.";
  if (status === 403) return "Sorğu rədd edildi. Səhifəni yeniləyib yenidən cəhd edin.";
  if (status === 0 || status >= 500) return "Xidmət hazırda əlçatan deyil. Bir az sonra yenidən cəhd edin.";
  return step === "phone" ? "Telefon nömrəsi qəbul edilmədi." : "Kod yanlışdır və ya vaxtı bitib.";
}
