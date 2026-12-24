import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1 rounded-chip border px-2 py-0.5 text-xs font-bold whitespace-nowrap [&>svg]:size-3",
  {
    variants: {
      variant: {
        neutral: "border-mist-deep bg-mist text-ink-soft",
        outline: "border-input bg-card text-ink-soft",
        success: "border-mint-deep bg-mint/20 text-ink",
        warning: "border-sun-deep bg-sun/30 text-ink",
        danger: "border-sakura-deep bg-sakura/15 text-ink",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

function Badge({ className, variant, ...props }: ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
