"use client";

import { useCartCount } from "@/components/store/cart-store";

export function CartBadge() {
  const count = useCartCount();
  if (count === 0) return null;
  return (
    <span
      key={count}
      className="pop absolute -top-1.5 -right-2 grid h-5 min-w-5 place-items-center rounded-full border-2 border-ink bg-sakura px-1 text-[0.6875rem] leading-none font-extrabold text-ink"
    >
      {count > 99 ? "99+" : count}
    </span>
  );
}
