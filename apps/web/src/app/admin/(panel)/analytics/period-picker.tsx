"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { lastDays, presets, type Period } from "@/lib/admin/analytics";
import { dateStamp } from "@/lib/admin/format";

export function PeriodPicker({
  period,
  problem,
  onChange,
}: {
  period: Period;
  problem: string | null;
  onChange: (period: Period) => void;
}) {
  const today = dateStamp();
  return (
    <div role="group" aria-label="Dövr" className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {presets.map(({ days, label }) => {
          const preset = lastDays(days, today);
          const chosen = preset.from === period.from && preset.to === period.to;
          return (
            <Button
              key={days}
              size="sm"
              variant={chosen ? "default" : "outline"}
              aria-pressed={chosen}
              onClick={() => onChange(preset)}
            >
              {label}
            </Button>
          );
        })}
        <label className="flex items-center gap-2">
          <span className="text-muted-foreground text-xs">Bu gündən</span>
          <Input
            type="date"
            value={period.from}
            max={today}
            onChange={(event) => onChange({ ...period, from: event.target.value })}
            className="w-40"
          />
        </label>
        <label className="flex items-center gap-2">
          <span className="text-muted-foreground text-xs">Bu günədək</span>
          <Input
            type="date"
            value={period.to}
            max={today}
            onChange={(event) => onChange({ ...period, to: event.target.value })}
            className="w-40"
          />
        </label>
      </div>
      {problem ? (
        <p role="alert" className="text-destructive font-bold">
          {problem}
        </p>
      ) : null}
    </div>
  );
}
