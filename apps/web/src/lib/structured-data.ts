import type { ProductDetail, StockStatus } from "@/lib/api/types";

const availability: Record<StockStatus, string> = {
  IN_STOCK: "https://schema.org/InStock",
  LOW_STOCK: "https://schema.org/LimitedAvailability",
  OUT_OF_STOCK: "https://schema.org/OutOfStock",
};

export type ProductAddresses = { site: string; product: string; catalog: string; category: string };

export function productJsonLd(product: ProductDetail, addresses: ProductAddresses, catalogName: string) {
  const images = product.images.length > 0 ? product.images : product.imageUrl ? [product.imageUrl] : [];
  const steps = [
    { name: catalogName, item: addresses.catalog },
    { name: product.category.name, item: addresses.category },
    { name: product.name, item: addresses.product },
  ];

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        "@id": `${addresses.product}#product`,
        name: product.name,
        ...(product.description && { description: product.description }),
        ...(images.length > 0 && { image: images.map((image) => new URL(image, addresses.site).href) }),
        category: product.category.name,
        url: addresses.product,
        ...(product.ratingCount > 0 && {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: product.rating,
            reviewCount: product.ratingCount,
          },
        }),
        offers: product.variants.map((variant) => ({
          "@type": "Offer",
          ...(variant.name && { name: variant.name }),
          sku: variant.sku,
          price: variant.price,
          priceCurrency: "AZN",
          availability: availability[variant.stockStatus],
          url: addresses.product,
        })),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: steps.map((step, index) => ({ "@type": "ListItem", position: index + 1, ...step })),
      },
    ],
  };
}

export function toJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
