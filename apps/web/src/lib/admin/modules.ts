import {
  Chart2,
  DiscountShape,
  Medal,
  Shop,
  ShoppingBag,
  type Icon,
} from "iconsax-reactjs";

export type PendingModule = {
  slug: string;
  title: string;
  icon: Icon;
  manages: string[];
};

export const pendingModules = {
  orders: {
    slug: "orders",
    title: "Sifarişlər",
    icon: ShoppingBag,
    manages: [
      "Sifarişlərin siyahısı və axtarışı",
      "Sifariş statusunun dəyişdirilməsi",
      "Çatdırılma və filialdan götürmə",
      "Ödəniş vəziyyəti və geri qaytarmalar",
    ],
  },
  loyalty: {
    slug: "loyalty",
    title: "Bonus sistemi",
    icon: Medal,
    manages: [
      "Bonus qazanma qaydaları",
      "Səviyyələr və üstünlükləri",
      "Bonus hərəkətləri jurnalı",
      "Fərdi təkliflər",
      "Bonus tapşırıqları",
    ],
  },
  campaigns: {
    slug: "campaigns",
    title: "Kampaniyalar",
    icon: DiscountShape,
    manages: ["Endirim kampaniyaları", "Promo kodlar", "Hədiyyə sertifikatları", "Referal proqramı"],
  },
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
