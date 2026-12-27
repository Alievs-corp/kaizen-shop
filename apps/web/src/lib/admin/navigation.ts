import {
  Chart2,
  Box,
  Box1,
  Building,
  Calendar,
  Card,
  Category2,
  DiscountShape,
  Element4,
  Gift,
  Heart,
  MagicStar,
  Medal,
  MessageQuestion,
  Messages1,
  Note,
  NotificationBing,
  PercentageSquare,
  Profile2User,
  Setting2,
  Shop,
  ShoppingBag,
  Star1,
  TaskSquare,
  TicketDiscount,
  TruckFast,
  UserSquare,
  WalletMoney,
  type Icon,
} from "iconsax-reactjs";

import type { Permission } from "@/lib/api/types";

export type NavItem = { title: string; href: string; icon: Icon; access?: Permission | "ADMIN" };

export type NavGroup = { label: string | null; items: NavItem[] };

export type Crumb = { label: string; href?: string };

export const navigation: NavGroup[] = [
  { label: null, items: [{ title: "İdarə paneli", href: "/admin", icon: Element4 }] },
  {
    label: "Kataloq",
    items: [
      { title: "Məhsullar", href: "/admin/products", icon: Box1, access: "CATALOG" },
      { title: "Kateqoriyalar", href: "/admin/categories", icon: Category2, access: "CATALOG" },
      { title: "Anime kainatları", href: "/admin/franchises", icon: MagicStar, access: "CATALOG" },
    ],
  },
  {
    label: "Satış",
    items: [
      { title: "Sifarişlər", href: "/admin/orders", icon: ShoppingBag, access: "ORDERS" },
      { title: "Çatdırılma", href: "/admin/delivery-zones", icon: TruckFast, access: "ORDERS" },
      { title: "Müştərilər", href: "/admin/customers", icon: Profile2User, access: "CUSTOMERS" },
      { title: "Mystery Box", href: "/admin/mystery-box", icon: Box, access: "MYSTERY_BOXES" },
    ],
  },
  {
    label: "Bonus və endirimlər",
    items: [
      { title: "Bonus qaydaları", href: "/admin/loyalty", icon: Medal, access: "LOYALTY" },
      { title: "Bonus hesabları", href: "/admin/bonus-accounts", icon: WalletMoney, access: "LOYALTY" },
      { title: "Kampaniyalar", href: "/admin/campaigns", icon: DiscountShape, access: "LOYALTY" },
      { title: "Promo kodlar", href: "/admin/promo-codes", icon: TicketDiscount, access: "LOYALTY" },
      { title: "Sertifikatlar", href: "/admin/certificates", icon: Card, access: "LOYALTY" },
    ],
  },
  {
    label: "İcma",
    items: [
      { title: "İstək siyahısı", href: "/admin/wishlist", icon: Heart, access: "WISHLIST" },
      { title: "Rəylər", href: "/admin/reviews", icon: Star1, access: "REVIEWS" },
      { title: "Tədbirlər", href: "/admin/events", icon: Calendar, access: "ACTIVITY" },
      { title: "Çəkilişlər", href: "/admin/giveaways", icon: Gift, access: "ACTIVITY" },
      { title: "Bonus tapşırıqları", href: "/admin/quests", icon: TaskSquare, access: "ACTIVITY" },
      { title: "Xəbərlər", href: "/admin/news", icon: Note, access: "ACTIVITY" },
      { title: "Bildirişlər", href: "/admin/notifications", icon: NotificationBing, access: "BROADCASTS" },
    ],
  },
  {
    label: "Dəstək",
    items: [
      { title: "Yazışmalar", href: "/admin/support", icon: Messages1, access: "SUPPORT" },
      { title: "Suallar", href: "/admin/faq", icon: MessageQuestion, access: "SUPPORT" },
    ],
  },
  {
    label: "Mağaza",
    items: [
      { title: "Satıcılar", href: "/admin/sellers", icon: Shop, access: "ADMIN" },
      { title: "Komissiya", href: "/admin/commission", icon: PercentageSquare, access: "ADMIN" },
      { title: "Filiallar", href: "/admin/branches", icon: Building, access: "BRANCHES" },
    ],
  },
  {
    label: "Sistem",
    items: [
      { title: "Statistika", href: "/admin/analytics", icon: Chart2, access: "ANALYTICS" },
      { title: "Əməkdaşlar", href: "/admin/staff", icon: UserSquare, access: "ADMIN" },
      { title: "Parametrlər", href: "/admin/settings", icon: Setting2 },
    ],
  },
];

export const sellerNavigation: NavGroup[] = [
  {
    label: "Satıcı bölməsi",
    items: [
      { title: "Məhsullar", href: "/admin/seller/products", icon: Box1 },
      { title: "Sifarişlər", href: "/admin/seller/orders", icon: ShoppingBag },
      { title: "Hesablaşma", href: "/admin/seller/account", icon: WalletMoney },
    ],
  },
];

export function findNavItem(pathname: string): { item: NavItem; group: string | null } | null {
  for (const group of [...navigation, ...sellerNavigation]) {
    for (const item of group.items) {
      const matches =
        item.href === "/admin"
          ? pathname === item.href
          : pathname === item.href || pathname.startsWith(`${item.href}/`);
      if (matches) return { item, group: group.label };
    }
  }
  return null;
}

const detailLabels: Record<string, string> = {
  "/admin/orders": "Sifariş",
  "/admin/support": "Yazışma",
  "/admin/notifications": "Bildiriş",
  "/admin/customers": "Müştəri",
};

export function crumbsFor(pathname: string): Crumb[] {
  const match = findNavItem(pathname);
  if (!match) return [{ label: "İdarə paneli", href: "/admin" }, { label: "Tapılmadı" }];
  const crumbs: Crumb[] = match.group ? [{ label: match.group }] : [];
  crumbs.push({ label: match.item.title, href: match.item.href });
  const rest = pathname.slice(match.item.href.length).split("/").filter(Boolean);
  if (match.item.href === "/admin/sellers" && rest[1] === "account") crumbs.push({ label: "Hesablaşma" });
  else if (rest.length > 0) crumbs.push({ label: rest[0] === "new" ? "Yeni" : (detailLabels[match.item.href] ?? "Redaktə") });
  return crumbs;
}
