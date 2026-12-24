import {
  Activity,
  Box,
  Building,
  Chart2,
  DiscountShape,
  Heart,
  Medal,
  NotificationBing,
  Profile2User,
  Setting2,
  Shop,
  ShoppingBag,
  Star1,
  UserSquare,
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
  customers: {
    slug: "customers",
    title: "Müştərilər",
    icon: Profile2User,
    manages: ["Müştəri profilləri və ünvanları", "Sifariş tarixçəsi", "Bonus balansı və səviyyə"],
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
    ],
  },
  campaigns: {
    slug: "campaigns",
    title: "Kampaniyalar",
    icon: DiscountShape,
    manages: ["Endirim kampaniyaları", "Promo kodlar", "Hədiyyə sertifikatları", "Referal proqramı"],
  },
  "mystery-box": {
    slug: "mystery-box",
    title: "Mystery Box",
    icon: Box,
    manages: ["Qutu növləri və qiymətləri", "Qutuların tərkibi", "Məhdud seriyalar və qalıq"],
  },
  wishlist: {
    slug: "wishlist",
    title: "İstək siyahısı",
    icon: Heart,
    manages: ["Müştərilərin məhsul istəkləri", "Səsvermə nəticələri", "Satışa çıxma bildirişini gözləyənlər"],
  },
  reviews: {
    slug: "reviews",
    title: "Rəylər",
    icon: Star1,
    manages: ["Məhsul və mağaza rəyləri", "Rəylərin dərc və ya rədd edilməsi", "Rəylərə cavablar"],
  },
  sellers: {
    slug: "sellers",
    title: "Satıcılar",
    icon: Shop,
    manages: ["Satıcı hesabları", "Komissiya faizləri", "Satıcılara ödənişlər", "Satıcı statistikası"],
  },
  activity: {
    slug: "activity",
    title: "Activity",
    icon: Activity,
    manages: ["Tədbirlər və qeydiyyatlar", "Hədiyyə çəkilişləri", "Bonus tapşırıqları", "Xəbərlər"],
  },
  notifications: {
    slug: "notifications",
    title: "Bildirişlər",
    icon: NotificationBing,
    manages: ["SMS bildirişləri", "Sayt daxilindəki bildirişlər", "Toplu göndərişlər"],
  },
  branches: {
    slug: "branches",
    title: "Filiallar",
    icon: Building,
    manages: ["Filialların ünvanı və iş saatları", "Xəritədəki koordinatlar", "Əlaqə nömrələri"],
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
  staff: {
    slug: "staff",
    title: "Əməkdaşlar",
    icon: UserSquare,
    manages: ["Əməkdaş hesabları", "Rollar və icazələr", "Dəyişiklik jurnalı"],
  },
  settings: {
    slug: "settings",
    title: "Parametrlər",
    icon: Setting2,
    manages: ["Mağazanın əlaqə məlumatları", "Sosial şəbəkə keçidləri", "Ümumi tənzimləmələr"],
  },
} satisfies Record<string, PendingModule>;

export function findPendingModule(segments: readonly string[]): PendingModule | null {
  const [slug, ...rest] = segments;
  if (!slug || rest.length > 0 || !Object.hasOwn(pendingModules, slug)) return null;
  return pendingModules[slug as keyof typeof pendingModules];
}
