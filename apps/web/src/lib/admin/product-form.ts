import { z } from "zod";

import { fieldPath, localizedField, localizedValues, slugField, textField } from "./fields";
import type { AdminProduct, ProductPayload } from "./types";

export const maxImages = 12;
export const maxAttributes = 30;
export const maxVariants = 100;
export const maxStock = 1_000_000;

const pricePattern = /^\d{1,10}(?:[.,]\d{1,2})?$/;

export function toQepik(value: string): bigint | null {
  const text = value.trim();
  if (!pricePattern.test(text)) return null;
  const [whole = "0", fraction = ""] = text.replace(",", ".").split(".");
  return BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, "0"));
}

export function normalizePrice(value: string): string {
  return value.trim().replace(",", ".");
}

export const priceField = z
  .string()
  .trim()
  .refine((value) => (toQepik(value) ?? BigInt(0)) > BigInt(0), "0-dan böyük qiymət yazın, məsələn 49.90");

const optionalPrice = z
  .string()
  .trim()
  .refine((value) => value === "" || (toQepik(value) ?? BigInt(0)) > BigInt(0), "Qiyməti 49.90 kimi yazın və ya boş buraxın");

export const stockField = z
  .string()
  .trim()
  .refine((value) => /^\d{1,7}$/.test(value) && Number(value) <= maxStock, "0 və ya müsbət tam ədəd yazın");

export const productFormSchema = z
  .object({
    name: localizedField(255, "Azərbaycan dilində ad yazın"),
    description: localizedField(4000),
    slug: slugField(255),
    categoryId: z.string().min(1, "Kateqoriya seçin"),
    franchiseId: z.string(),
    sellerId: z.string(),
    previousSellerId: z.string(),
    status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
    isNew: z.boolean(),
    images: z.array(z.string()).max(maxImages, `Ən çox ${maxImages} şəkil ola bilər`),
    attributes: z
      .array(
        z.object({
          name: localizedField(120, "Xüsusiyyətin adını yazın"),
          value: localizedField(255, "Dəyəri yazın"),
        }),
      )
      .max(maxAttributes),
    variants: z
      .array(
        z.object({
          variantId: z.string(),
          name: localizedField(160),
          sku: textField(80),
          price: priceField,
          compareAtPrice: optionalPrice,
          stock: stockField,
          previousStock: z.number().nullable(),
          active: z.boolean(),
        }),
      )
      .min(1, "Ən azı bir variant lazımdır")
      .max(maxVariants),
  })
  .superRefine((values, context) => {
    const skus = new Set<string>();
    values.variants.forEach((variant, index) => {
      const price = toQepik(variant.price);
      const previous = variant.compareAtPrice ? toQepik(variant.compareAtPrice) : null;
      if (price !== null && previous !== null && previous <= price) {
        context.addIssue({
          code: "custom",
          path: ["variants", index, "compareAtPrice"],
          message: "Köhnə qiymət cari qiymətdən yüksək olmalıdır",
        });
      }
      if (values.variants.length > 1 && !variant.name.az) {
        context.addIssue({
          code: "custom",
          path: ["variants", index, "name", "az"],
          message: "Bir neçə variant varsa, hər birinə ad yazın",
        });
      }
      if (variant.sku && skus.has(variant.sku)) {
        context.addIssue({ code: "custom", path: ["variants", index, "sku"], message: "Bu SKU formada təkrarlanır" });
      }
      skus.add(variant.sku);
    });
    if (values.status === "ACTIVE" && !values.variants.some((variant) => variant.active)) {
      context.addIssue({
        code: "custom",
        path: ["status"],
        message: "Aktiv məhsulun ən azı bir aktiv variantı olmalıdır",
      });
    }
  });

export type ProductFormValues = z.infer<typeof productFormSchema>;

export type VariantFormValues = ProductFormValues["variants"][number];

export const emptyVariant: VariantFormValues = {
  variantId: "",
  name: { az: "", ru: "", en: "" },
  sku: "",
  price: "",
  compareAtPrice: "",
  stock: "0",
  previousStock: null,
  active: true,
};

export const emptyAttribute: ProductFormValues["attributes"][number] = {
  name: { az: "", ru: "", en: "" },
  value: { az: "", ru: "", en: "" },
};

export function productValues(product: AdminProduct | null): ProductFormValues {
  return {
    name: localizedValues(product?.name),
    description: localizedValues(product?.description),
    slug: product?.slug ?? "",
    categoryId: product?.categoryId ?? "",
    franchiseId: product?.franchiseId ?? "",
    sellerId: product?.seller?.id ?? "",
    previousSellerId: product?.seller?.id ?? "",
    status: product?.status ?? "DRAFT",
    isNew: product?.isNew ?? true,
    images: product?.images ?? [],
    attributes: (product?.attributes ?? []).map((item) => ({
      name: localizedValues(item.name),
      value: localizedValues(item.value),
    })),
    variants: product
      ? product.variants.map((variant) => ({
          variantId: variant.id,
          name: localizedValues(variant.name),
          sku: variant.sku,
          price: variant.price,
          compareAtPrice: variant.compareAtPrice ?? "",
          stock: String(variant.stock),
          previousStock: variant.stock,
          active: variant.active,
        }))
      : [emptyVariant],
  };
}

export function productPayload(values: ProductFormValues): ProductPayload {
  return {
    name: values.name,
    description: values.description,
    slug: values.slug,
    categoryId: values.categoryId,
    franchiseId: values.franchiseId || null,
    ...(values.sellerId === values.previousSellerId ? {} : { sellerId: values.sellerId || null }),
    status: values.status,
    isNew: values.isNew,
    images: values.images,
    attributes: values.attributes,
    variants: values.variants.map((variant) => ({
      id: variant.variantId || null,
      name: variant.name,
      sku: variant.sku,
      price: normalizePrice(variant.price),
      compareAtPrice: variant.compareAtPrice ? normalizePrice(variant.compareAtPrice) : null,
      stock: Number.parseInt(variant.stock, 10),
      previousStock: variant.previousStock,
      active: variant.active,
    })),
  };
}

const formFields = [
  /^(?:name|description)\.(?:az|ru|en)$/,
  /^(?:slug|categoryId|franchiseId|sellerId|status|isNew|images)$/,
  /^attributes\.\d+\.(?:name|value)\.(?:az|ru|en)$/,
  /^variants\.\d+\.(?:sku|price|compareAtPrice|stock|name\.(?:az|ru|en))$/,
];

export function isProductField(path: string): boolean {
  return formFields.some((pattern) => pattern.test(fieldPath(path)));
}
