"use client";

import { MinusSquare, TickSquare } from "iconsax-reactjs";
import { Checkbox as CheckboxPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

function Checkbox({ className, checked, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
  const Mark = checked === "indeterminate" ? MinusSquare : TickSquare;
  return (
    <CheckboxPrimitive.Root
      data-slot="checkbox"
      checked={checked}
      className={cn(
        "relative inline-flex size-5 shrink-0 cursor-pointer items-center justify-center rounded-sm border-2 border-input bg-card align-middle outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-transparent data-[state=indeterminate]:border-transparent",
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="absolute -inset-1 text-cobalt">
        <Mark variant="Bold" className="size-6" aria-hidden="true" />
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

export { Checkbox };
