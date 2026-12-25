import type { Metadata } from "next";
import { Star1 } from "iconsax-reactjs";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { AddToCart } from "@/components/store/add-to-cart";
import { FavouriteButton } from "@/components/store/favourite-button";
import { Gallery } from "@/components/store/gallery";
import { JsonLd } from "@/components/store/json-ld";
import { accentFor, ProductCard } from "@/components/store/product-card";
import { ProductReviews } from "@/components/store/product-reviews";
import { SectionHead } from "@/components/store/section-head";
import { ShareButton } from "@/components/store/share-button";
import { TransitionLink } from "@/components/store/transition-link";
import { getProduct, getSimilarProducts } from "@/lib/api/store";
import { siteUrl } from "@/lib/env";
import { pageMetadata, pageUrl } from "@/lib/seo";
import { productJsonLd } from "@/lib/structured-data";

export async function generateMetadata({ params }: PageProps<"/[locale]/product/[slug]">): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = await getProduct(locale, slug);
  if (!product) return {};
  return pageMetadata({
    locale,
    path: `/product/${product.slug}`,
    title: product.name,
    description: product.description.slice(0, 160),
    image: product.imageUrl,
  });
}

export default async function ProductPage({ params }: PageProps<"/[locale]/product/[slug]">) {
  const { locale, slug } = await params;
  setRequestLocale(locale);
  const product = await getProduct(locale, slug);
  if (!product) notFound();
  const [t, nav, similar] = await Promise.all([
    getTranslations("product"),
    getTranslations("nav"),
    getSimilarProducts(locale, slug),
  ]);
  const structuredData = productJsonLd(
    product,
    {
      site: siteUrl,
      product: pageUrl(locale, `/product/${product.slug}`),
      catalog: pageUrl(locale, "/catalog"),
      category: pageUrl(locale, `/catalog?category=${product.category.slug}`),
    },
    nav("catalog"),
  );
  const images = product.images.length > 0 ? product.images : product.imageUrl ? [product.imageUrl] : [];

  return (
    <>
      <JsonLd data={structuredData} />
      <div className="wrap grid gap-8 py-6 lg:grid-cols-[1.1fr_1fr] lg:gap-14 lg:py-12">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <Gallery images={images} alt={product.name} accent={accentFor(product.category.slug)} />
        </div>
        <div className="space-y-6">
          <div className="flex flex-wrap gap-2">
            <TransitionLink
              href={`/catalog?category=${product.category.slug}`}
              transitionLabel={product.category.name}
              className="chip"
            >
              {product.category.name}
            </TransitionLink>
            {product.franchise && (
              <TransitionLink
                href={`/catalog?franchise=${product.franchise.slug}`}
                transitionLabel={product.franchise.name}
                className="chip"
              >
                {product.franchise.name}
              </TransitionLink>
            )}
          </div>
          <h1 className="rise display text-5xl text-balance sm:text-7xl">{product.name}</h1>
          {product.ratingCount > 0 && (
            <p className="flex items-center gap-1.5 font-extrabold">
              <Star1 size={18} variant="Bold" className="text-sun-deep" />
              {product.rating.toFixed(1)}
              <span className="text-ink-soft">({product.ratingCount})</span>
            </p>
          )}
          <AddToCart variants={product.variants} imageUrl={images[0] ?? null} />
          <div className="flex flex-wrap items-start gap-4">
            <FavouriteButton productId={product.id} />
            <ShareButton title={product.name} />
          </div>

          <section className="border-t-2 border-ink pt-6">
            <h2 className="display mb-3 text-3xl">{t("about")}</h2>
            <p className="leading-relaxed font-medium whitespace-pre-line text-ink-soft">{product.description}</p>
          </section>

          {product.attributes.length > 0 && (
            <section>
              <h2 className="display mb-3 text-3xl">{t("details")}</h2>
              <dl className="overflow-hidden rounded-cel border-2 border-ink">
                {product.attributes.map((attribute) => (
                  <div key={attribute.name} className="flex justify-between gap-4 px-4 py-3 odd:bg-mist">
                    <dt className="font-bold text-ink-soft">{attribute.name}</dt>
                    <dd className="text-right font-extrabold">{attribute.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>
      </div>

      <ProductReviews slug={product.slug} />

      {similar.length > 0 && (
        <section className="bg-mist py-14">
          <div className="wrap">
            <SectionHead title={t("similar")} kana="おすすめ" />
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {similar.slice(0, 4).map((item, index) => (
                <ProductCard key={item.id} product={item} index={index} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
