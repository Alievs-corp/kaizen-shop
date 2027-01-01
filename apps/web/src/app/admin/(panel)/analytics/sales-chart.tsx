"use client";

import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { amountScale, labelEvery, pointLabel, shareOf, type SalesReport } from "@/lib/admin/analytics";
import { formatCount } from "@/lib/admin/format";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

export function SalesChart({ report }: { report: SalesReport }) {
  const { points, step } = report;
  const { top, ticks } = amountScale(points.map((point) => point.sales));
  const every = labelEvery(points.length);
  return (
    <figure className="flex flex-col gap-3">
      <figcaption className="font-bold">
        {step === "DAY" ? "Günlər üzrə satış, ₼" : "Aylar üzrə satış, ₼"}
      </figcaption>
      <div className="flex gap-2">
        <div aria-hidden="true" className="text-muted-foreground relative h-56 w-12 shrink-0 text-xs tabular-nums">
          {ticks.map((tick) => (
            <span
              key={tick}
              className="absolute right-0 translate-y-1/2 leading-none"
              style={{ bottom: `${(tick / top) * 100}%` }}
            >
              {formatCount(tick)}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative h-56">
            {ticks.map((tick) => (
              <span
                key={tick}
                aria-hidden="true"
                className="bg-border absolute inset-x-0 h-px"
                style={{ bottom: `${(tick / top) * 100}%` }}
              />
            ))}
            <ul className="absolute inset-0 flex">
              {points.map((point) => {
                const label = pointLabel(point.date, step);
                const readout = `${formatPrice(point.sales)}, ${formatCount(point.orders)} sifariş`;
                return (
                  <li key={point.date} className="h-full min-w-0 flex-1">
                    <Tooltip delayDuration={0}>
                      <TooltipTrigger
                        aria-label={`${label}: ${readout}`}
                        className="group flex size-full items-end justify-center px-px outline-none"
                      >
                        <span
                          className="bg-cobalt group-hover:bg-cobalt-deep group-focus-visible:bg-cobalt-deep dark:bg-mint dark:group-hover:bg-mint-deep dark:group-focus-visible:bg-mint-deep group-focus-visible:ring-ring w-full max-w-6 rounded-t-[4px] group-focus-visible:ring-2"
                          style={{ height: `${shareOf(point.sales, top)}%` }}
                        />
                      </TooltipTrigger>
                      <TooltipContent>
                        <span className="block text-sm">{formatPrice(point.sales)}</span>
                        <span className="block font-normal">{`${label}, ${formatCount(point.orders)} sifariş`}</span>
                      </TooltipContent>
                    </Tooltip>
                  </li>
                );
              })}
            </ul>
          </div>
          <div aria-hidden="true" className="text-muted-foreground mt-2 flex text-xs">
            {points.map((point, index) => (
              <span key={point.date} className="relative h-4 min-w-0 flex-1">
                {index % every === 0 ? (
                  <span
                    className={cn(
                      "absolute left-1/2 -translate-x-1/2 whitespace-nowrap",
                      (index / every) % 3 !== 0 && "max-md:hidden",
                    )}
                  >
                    {pointLabel(point.date, step)}
                  </span>
                ) : null}
              </span>
            ))}
          </div>
        </div>
      </div>
    </figure>
  );
}
