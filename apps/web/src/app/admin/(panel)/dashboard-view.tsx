"use client";

import {
  Box1,
  Category2,
  Danger,
  MagicStar,
  Profile2User,
  Refresh2,
  TickCircle,
  Warning2,
  type Icon,
} from "iconsax-reactjs";
import Link from "next/link";

import { PageHeader } from "@/components/admin/page-header";
import { ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { canOpen } from "@/lib/admin/access";
import { useGetDashboardQuery } from "@/lib/admin/api/dashboard";
import { describeError } from "@/lib/admin/api/errors";
import { formatCount } from "@/lib/admin/format";
import type { DashboardSummary } from "@/lib/admin/types";
import type { User } from "@/lib/api/types";
import { cn } from "@/lib/utils";

type Tile = {
  key: keyof DashboardSummary;
  label: string;
  icon: Icon;
  tone: string;
  href?: string;
};

const tiles: Tile[] = [
  { key: "productCount", label: "Məhsullar", icon: Box1, tone: "bg-cobalt text-paper", href: "/admin/products" },
  { key: "activeProductCount", label: "Aktiv məhsullar", icon: TickCircle, tone: "bg-mint text-ink" },
  { key: "outOfStockCount", label: "Stokda bitib", icon: Danger, tone: "bg-sakura text-ink" },
  { key: "lowStockCount", label: "Stoku azalıb", icon: Warning2, tone: "bg-sun text-ink" },
  {
    key: "categoryCount",
    label: "Kateqoriyalar",
    icon: Category2,
    tone: "bg-mist-deep text-ink",
    href: "/admin/categories",
  },
  { key: "franchiseCount", label: "Anime dünyaları", icon: MagicStar, tone: "bg-mist-deep text-ink" },
  {
    key: "customerCount",
    label: "Müştərilər",
    icon: Profile2User,
    tone: "bg-mist-deep text-ink",
    href: "/admin/customers",
  },
];

const tileClasses = "flex items-center gap-4 rounded-lg border-2 border-ink bg-card p-4 shadow-cel-sm";

function TileBody({ tile, value }: { tile: Tile; value: number }) {
  const IconComponent = tile.icon;
  return (
    <>
      <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-md border-2 border-ink", tile.tone)}>
        <IconComponent variant="Bold" className="size-6" aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="font-display text-4xl leading-none font-black italic tabular-nums">{formatCount(value)}</span>
        <span className="text-muted-foreground">{tile.label}</span>
      </span>
    </>
  );
}

export function DashboardView({ user }: { user: User | null }) {
  const { data, error, isFetching, refetch } = useGetDashboardQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  return (
    <>
      <PageHeader
        title="İdarə paneli"
        description="Kataloq və müştərilər üzrə cari rəqəmlər."
        actions={
          <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
            <Refresh2 className={cn(isFetching && "animate-spin")} />
            Yenilə
          </Button>
        }
      />
      {error ? <ErrorState message={describeError(error)} onRetry={() => refetch()} /> : null}
      {data ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {tiles.map((tile) => (
            <li key={tile.key}>
              {tile.href && user && canOpen(user, tile.href) ? (
                <Link
                  href={tile.href}
                  className={cn(
                    tileClasses,
                    "transition-transform outline-none hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring",
                  )}
                >
                  <TileBody tile={tile} value={data[tile.key]} />
                </Link>
              ) : (
                <div className={tileClasses}>
                  <TileBody tile={tile} value={data[tile.key]} />
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {!data && !error ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-busy="true">
          {tiles.map((tile) => (
            <Skeleton key={tile.key} className="h-22" />
          ))}
        </div>
      ) : null}
    </>
  );
}
