import { describe, expect, it } from "vitest";

import type { ProductDetail } from "@/lib/api/types";

import { productJsonLd, toJsonLd } from "./structured-data";

const category = { id: "c", slug: "geyim", name: "Geyim" };

const product: ProductDetail = {
  id: "p",
  slug: "hudi",
  name: "Hudi",
  category,
  franchise: null,
  imageUrl: "/demo/hudi.webp",
  price: "69.00",
  compareAtPrice: null,
  defaultVariantId: "v1",
  stockStatus: "IN_STOCK",
  isNew: false,
  rating: 0,
  ratingCount: 0,
  description: "",
  images: ["/demo/hudi.webp", "https://cdn.example/images/x/1280.webp"],
  attributes: [],
  variants: [
    { id: "v1", sku: "H-M", name: "M", price: "69.00", compareAtPrice: null, stock: 9, stockStatus: "IN_STOCK" },
    { id: "v2", sku: "H-L", name: "", price: "72.50", compareAtPrice: null, stock: 0, stockStatus: "OUT_OF_STOCK" },
  ],
};

const addresses = {
  site: "https://kaizen.example",
  product: "https://kaizen.example/product/hudi",
  catalog: "https://kaizen.example/catalog",
  category: "https://kaizen.example/catalog?category=geyim",
};

describe("product structured data", () => {
  it("describes every variant with its own price and stock", () => {
    const [item] = productJsonLd(product, addresses, "Kataloq")["@graph"];
    expect(item).toMatchObject({
      image: ["https://kaizen.example/demo/hudi.webp", "https://cdn.example/images/x/1280.webp"],
      offers: [
        { sku: "H-M", price: "69.00", priceCurrency: "AZN", availability: "https://schema.org/InStock" },
        { sku: "H-L", price: "72.50", availability: "https://schema.org/OutOfStock" },
      ],
    });
  });

  it("claims a rating only when there are reviews", () => {
    const [plain] = productJsonLd(product, addresses, "Kataloq")["@graph"];
    expect(plain).not.toHaveProperty("aggregateRating");
    expect(plain).not.toHaveProperty("description");
    const [rated] = productJsonLd({ ...product, rating: 4.5, ratingCount: 2 }, addresses, "Kataloq")["@graph"];
    expect(rated).toMatchObject({ aggregateRating: { ratingValue: 4.5, reviewCount: 2 } });
  });

  it("cannot close the script tag it is written into", () => {
    const text = toJsonLd({ name: "</script><script>alert(1)</script>" });
    expect(text).not.toContain("<");
    expect(JSON.parse(text)).toEqual({ name: "</script><script>alert(1)</script>" });
  });
});
