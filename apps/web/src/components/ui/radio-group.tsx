"use client";

import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

function RadioGroup({ className, ...props }: ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return <RadioGroupPrimitive.Root data-slot="radio-group" className={cn("grid gap-2", className)} {...props} />;
}

function RadioGroupItem({ className, ...props }: ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      className={cn(
        "cursor-pointer rounded-md border-2 border-mist-deep bg-card outline-none focus-visible:ring-2 focus-visible:ring-ring data-checked:border-ink data-checked:shadow-cel-sm",
        className,
      )}
      {...props}
    />
  );
}

export { RadioGroup, RadioGroupItem };
