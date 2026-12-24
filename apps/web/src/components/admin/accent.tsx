"use client";

import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { accentLabels, accents } from "@/lib/admin/categories";
import type { Accent } from "@/lib/api/types";
import { cn } from "@/lib/utils";

const swatches: Record<Accent, string> = {
  cobalt: "bg-cobalt",
  sakura: "bg-sakura",
  sun: "bg-sun",
  mint: "bg-mint",
};

export function AccentSwatch({ accent, className }: { accent: Accent; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-4 shrink-0 rounded-sm border-2 border-ink", swatches[accent], className)}
    />
  );
}

export function AccentPicker({
  id,
  value,
  onChange,
  describedBy,
}: {
  id: string;
  value: Accent;
  onChange: (value: Accent) => void;
  describedBy?: string;
}) {
  return (
    <RadioGroup
      id={id}
      value={value}
      onValueChange={(next) => onChange(next as Accent)}
      aria-label="Vurğu rəngi"
      aria-describedby={describedBy}
      className="grid-cols-2"
    >
      {accents.map((accent) => (
        <RadioGroupItem key={accent} value={accent} className="flex items-center gap-2 p-2 text-sm font-bold">
          <AccentSwatch accent={accent} className="size-6" />
          {accentLabels[accent]}
        </RadioGroupItem>
      ))}
    </RadioGroup>
  );
}
