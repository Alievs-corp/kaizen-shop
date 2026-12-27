"use client";

import { useState } from "react";

import { PageHeader } from "@/components/admin/page-header";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { lastDays, periodProblem } from "@/lib/admin/analytics";
import { dateStamp } from "@/lib/admin/format";

import { PeriodPicker } from "./period-picker";
import {
  CampaignReport,
  CategoryReport,
  DemandReport,
  PlaceReport,
  ProductReport,
  PromoReport,
} from "./reports";
import { SalesSummary } from "./sales-summary";

const tabs = [
  { id: "products", label: "Məhsullar", Report: ProductReport },
  { id: "categories", label: "Kateqoriyalar", Report: CategoryReport },
  { id: "places", label: "Filiallar", Report: PlaceReport },
  { id: "campaigns", label: "Kampaniyalar", Report: CampaignReport },
  { id: "promos", label: "Promo kodlar", Report: PromoReport },
  { id: "wishlist", label: "İstək siyahısı", Report: DemandReport },
] as const;

export function AnalyticsView() {
  const [draft, setDraft] = useState(() => lastDays(30, dateStamp()));
  const [period, setPeriod] = useState(draft);
  const problem = periodProblem(draft);

  return (
    <>
      <PageHeader
        title="Statistika"
        description="Ödənilmiş sifarişlər ödəniş gününə görə sayılır, Bakı vaxtı ilə."
      />
      <PeriodPicker
        period={draft}
        problem={problem}
        onChange={(next) => {
          setDraft(next);
          if (!periodProblem(next)) setPeriod(next);
        }}
      />
      <SalesSummary period={period} />
      <Tabs defaultValue="products">
        <TabsList aria-label="Hesabatlar" className="max-w-full flex-wrap">
          {tabs.map(({ id, label }) => (
            <TabsTrigger key={id} value={id}>
              {label}
            </TabsTrigger>
          ))}
        </TabsList>
        {tabs.map(({ id, Report }) => (
          <TabsContent key={id} value={id}>
            <Report period={period} />
          </TabsContent>
        ))}
      </Tabs>
    </>
  );
}
