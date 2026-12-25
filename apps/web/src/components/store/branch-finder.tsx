"use client";

import { Call, Clock, Location, Map1, Routing2 } from "iconsax-reactjs";
import { useTranslations } from "next-intl";
import { useRef, useState } from "react";

import { BranchMap } from "@/components/store/branch-map";
import type { Branch } from "@/lib/api/types";
import { branchAddress, directionsUrl } from "@/lib/store-data";
import { cn } from "@/lib/utils";

export function BranchFinder({ branches }: { branches: Branch[] }) {
  const t = useTranslations("branches");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const mapArea = useRef<HTMLDivElement>(null);
  const selected = branches.find((branch) => branch.id === selectedId);

  function show(id: string) {
    setSelectedId(id);
    mapArea.current?.scrollIntoView({ block: "nearest" });
  }

  return (
    <div className="wrap grid items-start gap-8 py-10 sm:py-14 lg:grid-cols-[1fr_1.4fr]">
      <div ref={mapArea} className="scroll-mt-24 lg:sticky lg:top-28 lg:order-2">
        <BranchMap branches={branches} selectedId={selectedId} onSelect={setSelectedId} />
        <p id="branch-map-help" className="mt-4 text-sm font-medium text-ink-soft max-lg:sr-only">
          {t("mapHelp")}
        </p>
        <p role="status" className="sr-only">
          {selected ? t("selected", { name: selected.name, address: branchAddress(selected) }) : ""}
        </p>
      </div>
      <ol className="grid gap-4">
        {branches.map((branch, index) => {
          const chosen = branch.id === selectedId;
          return (
            <li
              key={branch.id}
              className={cn("cel p-5 transition-colors", chosen ? "bg-sun" : "bg-paper")}
              aria-current={chosen}
            >
              <div className="flex items-start gap-4">
                <span
                  aria-hidden
                  className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink bg-mint font-extrabold"
                >
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <h2 className="display text-3xl break-words">{branch.name}</h2>
                  <p className="mt-2 flex items-start gap-2 font-medium">
                    <Location size={20} className="mt-0.5 shrink-0" />
                    {branchAddress(branch)}
                  </p>
                  {branch.openingHours && (
                    <p className="mt-1 flex items-start gap-2 font-medium">
                      <Clock size={20} className="mt-0.5 shrink-0" />
                      {branch.openingHours}
                    </p>
                  )}
                  {branch.phone && (
                    <a href={`tel:${branch.phone}`} className="flex min-h-11 items-center gap-2 font-extrabold">
                      <Call size={20} className="shrink-0" />
                      {branch.phone}
                    </a>
                  )}
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  type="button"
                  className="chip min-h-11 cursor-pointer text-ink"
                  aria-label={t("showNamed", { name: branch.name })}
                  onClick={() => show(branch.id)}
                >
                  <Map1 size={18} />
                  {t("show")}
                </button>
                <a
                  href={directionsUrl(branch)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="chip min-h-11 text-ink"
                  aria-label={t("directionsNamed", { name: branch.name })}
                >
                  <Routing2 size={18} />
                  {t("directions")}
                </a>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
