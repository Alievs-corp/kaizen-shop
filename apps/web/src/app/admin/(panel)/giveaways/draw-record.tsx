import type { GiveawayDraw } from "@/lib/admin/activity-types";
import { formatCount, formatDateTime } from "@/lib/admin/format";
import { cn } from "@/lib/utils";

export function DrawRecord({ draw }: { draw: GiveawayDraw }) {
  const facts = [
    { label: "Qaliblər seçilib", value: formatDateTime(draw.createdAt) },
    { label: "İştirakçı sayı", value: formatCount(draw.entryCount) },
    { label: "Qalib sayı", value: formatCount(draw.winners.length) },
    { label: "İştirakçı siyahısının SHA-256 izi", value: draw.entriesDigest, wide: true },
    ...(draw.seed ? [{ label: "Çəkilişin açarı", value: draw.seed, wide: true }] : []),
  ];
  return (
    <div className="flex flex-col gap-3 rounded-md border border-border bg-mist p-4">
      <dl className="grid gap-3 sm:grid-cols-3">
        {facts.map(({ label, value, wide }) => (
          <div key={label} className={cn("min-w-0", wide && "sm:col-span-3")}>
            <dt className="text-xs text-muted-foreground">{label}</dt>
            <dd className="font-bold break-all tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">
        {draw.seed
          ? "Nəticəni yoxlamaq üçün hər iştirakçı üçün «açar:iştirak nömrəsi» mətninin SHA-256 qiymətini hesablayın. Ən kiçik qiymətlər qaliblərdir. İştirak nömrələri CSV faylındadır."
          : "Müsabiqənin qaliblərini əməkdaş seçib. Seçim dəyişiklik jurnalında qeyd olunub."}
      </p>
    </div>
  );
}
