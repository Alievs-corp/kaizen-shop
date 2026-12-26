import {
  Box,
  Box1,
  Building,
  Calendar,
  Category2,
  Element4,
  Gift,
  Heart,
  MagicStar,
  MessageQuestion,
  Messages1,
  Note,
  NotificationBing,
  Setting2,
  Star1,
  TaskSquare,
  type Icon,
} from "iconsax-reactjs";

import { pendingModules, type PendingModule } from "./modules";

export type NavItem = { title: string; href: string; icon: Icon };

export type NavGroup = { label: string | null; items: NavItem[] };

export type Crumb = { label: string; href?: string };

function moduleItem({ slug, title, icon }: PendingModule): NavItem {
  return { title, icon, href: `/admin/${slug}` };
}

export const navigation: NavGroup[] = [
  { label: null, items: [{ title: "İdarə paneli", href: "/admin", icon: Element4 }] },
  {
    label: "Kataloq",
    items: [
      { title: "Məhsullar", href: "/admin/products", icon: Box1 },
      { title: "Kateqoriyalar", href: "/admin/categories", icon: Category2 },
      { title: "Anime kainatları", href: "/admin/franchises", icon: MagicStar },
    ],
  },
  {
    label: "Satış",
    items: [
      ...[
        pendingModules.orders,
        pendingModules.customers,
        pendingModules.loyalty,
        pendingModules.campaigns,
      ].map(moduleItem),
      { title: "Mystery Box", href: "/admin/mystery-box", icon: Box },
    ],
  },
  {
    label: "İcma",
    items: [
      { title: "İstək siyahısı", href: "/admin/wishlist", icon: Heart },
      { title: "Rəylər", href: "/admin/reviews", icon: Star1 },
      { title: "Tədbirlər", href: "/admin/events", icon: Calendar },
      { title: "Çəkilişlər", href: "/admin/giveaways", icon: Gift },
      { title: "Bonus tapşırıqları", href: "/admin/quests", icon: TaskSquare },
      { title: "Xəbərlər", href: "/admin/news", icon: Note },
      { title: "Bildirişlər", href: "/admin/notifications", icon: NotificationBing },
    ],
  },
  {
    label: "Dəstək",
    items: [
      { title: "Yazışmalar", href: "/admin/support", icon: Messages1 },
      { title: "Suallar", href: "/admin/faq", icon: MessageQuestion },
    ],
  },
  {
    label: "Mağaza",
    items: [
      moduleItem(pendingModules.sellers),
      { title: "Filiallar", href: "/admin/branches", icon: Building },
    ],
  },
  {
    label: "Sistem",
    items: [
      ...[pendingModules.analytics, pendingModules.staff].map(moduleItem),
      { title: "Parametrlər", href: "/admin/settings", icon: Setting2 },
    ],
  },
];

export function findNavItem(pathname: string): { item: NavItem; group: string | null } | null {
  for (const group of navigation) {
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
  "/admin/support": "Yazışma",
  "/admin/notifications": "Bildiriş",
};

export function crumbsFor(pathname: string): Crumb[] {
  const match = findNavItem(pathname);
  if (!match) return [{ label: "İdarə paneli", href: "/admin" }, { label: "Tapılmadı" }];
  const crumbs: Crumb[] = match.group ? [{ label: match.group }] : [];
  crumbs.push({ label: match.item.title, href: match.item.href });
  const rest = pathname.slice(match.item.href.length).split("/").filter(Boolean);
  if (rest.length > 0) crumbs.push({ label: rest[0] === "new" ? "Yeni" : (detailLabels[match.item.href] ?? "Redaktə") });
  return crumbs;
}
