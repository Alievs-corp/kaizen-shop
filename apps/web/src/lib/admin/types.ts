import type { Accent } from "@/lib/api/types";

export type LocalizedText = { az: string; ru: string | null; en: string | null };

export type DashboardSummary = {
  productCount: number;
  activeProductCount: number;
  outOfStockCount: number;
  lowStockCount: number;
  categoryCount: number;
  franchiseCount: number;
  customerCount: number;
};

export type AdminCategory = {
  id: string;
  parentId: string | null;
  slug: string;
  name: LocalizedText;
  accent: Accent;
  imageUrl: string | null;
  sortOrder: number;
  active: boolean;
  productCount: number;
};

export type CategoryPayload = {
  slug: string;
  name: { az: string; ru: string; en: string };
  parentId: string | null;
  accent: Accent;
  imageUrl: string | null;
  sortOrder: number;
  active: boolean;
};

export type ProductStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";

export type AdminProductRow = {
  id: string;
  slug: string;
  name: string | LocalizedText;
  categoryName: string | LocalizedText | null;
  franchiseName: string | LocalizedText | null;
  price: string;
  stock: number;
  status: ProductStatus;
  imageUrl: string | null;
  updatedAt: string;
};

export type ProductFilter = { q: string; category: string; status: ProductStatus | "" };

export type ProductListArgs = ProductFilter & { page: number; size: number };
