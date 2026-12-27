import type { Permission, User } from "@/lib/api/types";

import { isSellerPath } from "./auth";
import { findNavItem, navigation, sellerNavigation, type NavGroup } from "./navigation";

export const permissionLabels: Record<Permission, { label: string; hint: string }> = {
  CATALOG: { label: "Kataloq", hint: "Məhsullar, kateqoriyalar, anime kainatları və şəkillər" },
  CUSTOMERS: { label: "Müştərilər", hint: "Müştəri profillərinə və ünvanlarına baxmaq" },
  ORDERS: { label: "Sifarişlər", hint: "Sifarişlər, onların statusu, ödənişlər və geri qaytarma" },
  ANALYTICS: { label: "Statistika", hint: "Satış, müştəri və kampaniya hesabatları" },
  MYSTERY_BOXES: { label: "Mystery Box", hint: "Qutular, onların tərkibi və şəkilləri" },
  WISHLIST: { label: "İstək siyahısı", hint: "Müştərilərin istədiyi məhsullar" },
  REVIEWS: { label: "Rəylər", hint: "Rəylərin yoxlanması və cavablar" },
  ACTIVITY: { label: "Tədbirlər", hint: "Tədbirlər, çəkilişlər, bonus tapşırıqlarının cavabları və xəbərlər" },
  BROADCASTS: { label: "Bildirişlər", hint: "SMS və sayt bildirişlərinin göndərilməsi" },
  SUPPORT: { label: "Dəstək", hint: "Müştərilərlə yazışma və hazır suallar" },
  LOYALTY: { label: "Bonus və kampaniyalar", hint: "Bonus qaydalarına, balanslara, kampaniyalara, promo kodlara və sertifikatlara baxmaq" },
  BRANCHES: { label: "Filiallar", hint: "Filialların ünvanı, əlaqəsi və iş saatları" },
};

export const permissions = Object.keys(permissionLabels) as Permission[];

type Holder = Pick<User, "role" | "permissions">;

export function canOpen(user: Holder, pathname: string): boolean {
  if (user.role === "SELLER" || isSellerPath(pathname)) return user.role === "SELLER" && isSellerPath(pathname);
  const access = findNavItem(pathname)?.item.access;
  if (!access || user.role === "ADMIN") return true;
  return access !== "ADMIN" && user.permissions.includes(access);
}

export function navigationFor(user: Holder): NavGroup[] {
  return (user.role === "SELLER" ? sellerNavigation : navigation)
    .map((group) => ({ ...group, items: group.items.filter((item) => canOpen(user, item.href)) }))
    .filter((group) => group.items.length > 0);
}
