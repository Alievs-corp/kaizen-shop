"use client";

import { ArrowRight } from "iconsax-reactjs";
import { useTranslations } from "next-intl";

import { StoreImage } from "@/components/store/store-image";
import { TransitionLink } from "@/components/store/transition-link";
import type { AssistantAnswer, AssistantProduct } from "@/lib/api/support";
import type { StockStatus } from "@/lib/api/types";
import { formatPrice } from "@/lib/money";
import { branchAddress } from "@/lib/store-data";

const stockKeys = { IN_STOCK: "inStock", LOW_STOCK: "lowStock", OUT_OF_STOCK: "outOfStock" } as const;

function Offer({ name, price, stockStatus }: { name: string; price: string; stockStatus: StockStatus }) {
  const t = useTranslations("product");
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 text-sm font-bold">
      {name && <span>{name}</span>}
      <span className="text-base font-extrabold">{formatPrice(price)}</span>
      <span className="text-ink-soft">{t(stockKeys[stockStatus])}</span>
    </span>
  );
}

function ProductAnswer({ product }: { product: AssistantProduct }) {
  const offers = product.variants.length > 1 ? product.variants : [{ ...product, name: "" }];
  return (
    <li>
      <TransitionLink
        href={`/product/${product.slug}`}
        className="flex items-center gap-3 rounded-cel border-2 border-ink bg-paper p-3 hover:bg-mist"
      >
        <span className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-mist">
          {product.imageUrl && <StoreImage src={product.imageUrl} alt="" fill sizes="4rem" className="object-contain p-1" />}
        </span>
        <span className="min-w-0 flex-1 space-y-1">
          <span className="line-clamp-2 font-extrabold">{product.name}</span>
          {offers.map((offer, index) => (
            <Offer key={index} name={offer.name} price={offer.price} stockStatus={offer.stockStatus} />
          ))}
        </span>
        <ArrowRight size={18} className="shrink-0" />
      </TransitionLink>
    </li>
  );
}

export function AssistantReply({ answer, onHandover }: { answer: AssistantAnswer; onHandover: () => void }) {
  const t = useTranslations("support");

  if (answer.topic === "PRODUCTS") {
    return (
      <div className="space-y-3">
        <p className="font-bold">{t("foundProducts")}</p>
        <ul className="space-y-3">
          {answer.products.map((product) => (
            <ProductAnswer key={product.id} product={product} />
          ))}
        </ul>
      </div>
    );
  }
  if (answer.topic === "BRANCHES") {
    return (
      <div className="space-y-3">
        <p className="font-bold">{t("foundBranches")}</p>
        <ul className="space-y-3">
          {answer.branches.map((branch) => (
            <li key={branch.id}>
              <p className="font-extrabold">{branch.name}</p>
              <p className="font-medium">{branchAddress(branch)}</p>
              {branch.openingHours && <p className="font-medium">{branch.openingHours}</p>}
              {branch.phone && (
                <a href={`tel:${branch.phone}`} className="font-bold underline underline-offset-4">
                  {branch.phone}
                </a>
              )}
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (answer.topic === "CONTACTS" && answer.contacts) {
    const { phone, email, address } = answer.contacts;
    return (
      <div className="space-y-2">
        <p className="font-bold">{t("foundContacts")}</p>
        {phone && (
          <p>
            <a href={`tel:${phone}`} className="font-bold underline underline-offset-4">
              {phone}
            </a>
          </p>
        )}
        {email && (
          <p>
            <a href={`mailto:${email}`} className="font-bold break-all underline underline-offset-4">
              {email}
            </a>
          </p>
        )}
        {address && <p className="font-medium">{address}</p>}
        <TransitionLink href="/contact" className="chip" transitionLabel="トーク">
          {t("toContact")}
          <ArrowRight size={16} />
        </TransitionLink>
      </div>
    );
  }
  if (answer.faq) return <p className="font-medium break-words whitespace-pre-wrap">{answer.faq.answer}</p>;
  return (
    <div className="space-y-3">
      <p className="font-bold">{t("unknown")}</p>
      <button type="button" onClick={onHandover} className="btn btn-sakura">
        {t("handover")}
      </button>
    </div>
  );
}
