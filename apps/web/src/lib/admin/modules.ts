import {
  Chart2,
  Shop,
  type Icon,
} from "iconsax-reactjs";

export type PendingModule = {
  slug: string;
  title: string;
  icon: Icon;
  manages: string[];
};

export const pendingModules = {
  sellers: {
    slug: "sellers",
    title: "Satıcılar",
    icon: Shop,
    manages: ["Satıcı hesabları", "Komissiya faizləri", "Satıcılara ödənişlər", "Satıcı statistikası"],
  },
  analytics: {
    slug: "analytics",
    title: "Statistika",
    icon: Chart2,
    manages: [
      "Satış hesabatları",
      "Müştəri və promo hesabatları",
      "İstək siyahısı hesabatı",
      "Hesabatların ixracı",
    ],
  },
} satisfies Record<string, PendingModule>;

export function findPendingModule(segments: readonly string[]): PendingModule | null {
  const [slug, ...rest] = segments;
  if (!slug || rest.length > 0 || !Object.hasOwn(pendingModules, slug)) return null;
  return pendingModules[slug as keyof typeof pendingModules];
}
