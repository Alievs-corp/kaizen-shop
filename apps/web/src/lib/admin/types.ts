import type { Accent, ProductRef, ProductRequestStatus, ReviewReply, ReviewStatus } from "@/lib/api/types";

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

export type SellerRef = { id: string; name: string };

export type AdminProductRow = {
  id: string;
  slug: string;
  name: string | LocalizedText;
  categoryName: string | LocalizedText | null;
  franchiseName: string | LocalizedText | null;
  seller: SellerRef | null;
  price: string;
  stock: number;
  status: ProductStatus;
  imageUrl: string | null;
  updatedAt: string;
};

export type ProductFilter = { q: string; category: string; status: ProductStatus | ""; sellerId?: string };

export type ProductSorting = { id: string; desc: boolean };

export type ProductListArgs = ProductFilter & { sort: ProductSorting | null; page: number; size: number };

export type LocalizedInput = { az: string; ru: string; en: string };

export type AdminProduct = {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  categoryId: string;
  franchiseId: string | null;
  seller: SellerRef | null;
  status: ProductStatus;
  isNew: boolean;
  images: string[];
  attributes: { name: LocalizedText; value: LocalizedText }[];
  variants: {
    id: string;
    sku: string;
    name: LocalizedText;
    price: string;
    compareAtPrice: string | null;
    stock: number;
    active: boolean;
  }[];
  updatedAt: string;
};

export type ProductPayload = {
  slug: string;
  name: LocalizedInput;
  description: LocalizedInput;
  categoryId: string;
  franchiseId: string | null;
  sellerId?: string | null;
  status: ProductStatus;
  isNew: boolean;
  images: string[];
  attributes: { name: LocalizedInput; value: LocalizedInput }[];
  variants: {
    id: string | null;
    sku: string;
    name: LocalizedInput;
    price: string;
    compareAtPrice: string | null;
    stock: number;
    previousStock: number | null;
    active: boolean;
  }[];
};

export type BulkPayload = {
  productIds: string[];
  price: { mode: "SET" | "INCREASE_PERCENT" | "DECREASE_PERCENT"; value: string } | null;
  stock: { mode: "SET" | "ADD"; value: number } | null;
};

export type BulkResult = { productCount: number; variantCount: number };

export type UploadedImage = { id: string; url: string };

export type AdminFranchise = {
  id: string;
  slug: string;
  name: LocalizedText;
  accent: Accent;
  sortOrder: number;
  active: boolean;
  productCount: number;
};

export type FranchisePayload = {
  slug: string;
  name: LocalizedInput;
  accent: Accent;
  sortOrder: number;
  active: boolean;
};

export type VariantRef = {
  variantId: string;
  productId: string;
  slug: string;
  name: string;
  variantName: string;
  imageUrl: string | null;
  price: string;
  stock: number;
  onSale: boolean;
};

export type AdminMysteryBox = {
  id: string;
  slug: string;
  name: LocalizedText;
  description: LocalizedText;
  franchiseId: string | null;
  accent: Accent;
  imageUrl: string | null;
  price: string;
  approximateValue: string;
  itemCount: number;
  seriesLimit: number | null;
  soldCount: number;
  sortOrder: number;
  active: boolean;
  availableItems: number;
  pool: { variant: VariantRef; weight: number }[];
  updatedAt: string;
};

export type MysteryBoxPayload = {
  slug: string;
  name: LocalizedInput;
  description: LocalizedInput;
  franchiseId: string | null;
  accent: Accent;
  imageUrl: string | null;
  price: string;
  approximateValue: string;
  itemCount: number;
  seriesLimit: number | null;
  sortOrder: number;
  active: boolean;
  pool: { variantId: string; weight: number }[];
};

export type AdminBranch = {
  id: string;
  name: string;
  address: string;
  city: string;
  latitude: number;
  longitude: number;
  phone: string;
  openingHours: string;
  sortOrder: number;
  active: boolean;
};

export type BranchPayload = Omit<AdminBranch, "id" | "latitude" | "longitude"> & {
  latitude: string;
  longitude: string;
};

export type AdminProductRequest = {
  id: string;
  name: string;
  link: string | null;
  status: ProductRequestStatus;
  voteCount: number;
  authorName: string | null;
  product: ProductRef | null;
  createdAt: string;
};

export type ProductRequestListArgs = {
  q: string;
  status: ProductRequestStatus | "";
  sort: ProductSorting | null;
  page: number;
  size: number;
};

export type ReviewTarget = "PRODUCT" | "STORE";

export type AdminReview = {
  id: string;
  target: ReviewTarget;
  product: ProductRef | null;
  authorName: string | null;
  rating: number;
  text: string;
  photos: string[];
  verifiedPurchase: boolean;
  status: ReviewStatus;
  revision: number;
  reply: ReviewReply | null;
  createdAt: string;
  updatedAt: string;
};

export type ReviewListArgs = {
  q: string;
  status: ReviewStatus | "";
  target: ReviewTarget | "";
  rating: string;
  sort: ProductSorting | null;
  page: number;
  size: number;
};
