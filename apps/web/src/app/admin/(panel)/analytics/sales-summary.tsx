"use client";

import { FormSection } from "@/components/admin/form";
import { ExportButton } from "@/components/admin/export-button";
import { ErrorState } from "@/components/admin/states";
import { Skeleton } from "@/components/ui/skeleton";
import { customersCsv, salesCsv, type CustomerSales, type Period, type SalesReport } from "@/lib/admin/analytics";
import { useGetSalesReportQuery } from "@/lib/admin/api/analytics";
import { describeError } from "@/lib/admin/api/errors";
import { toCsv } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { formatCount } from "@/lib/admin/format";
import { formatPrice } from "@/lib/money";
import { cn } from "@/lib/utils";

import { SalesChart } from "./sales-chart";

function Tiles({ report }: { report: SalesReport }) {
  const tiles = [
    ["Satış", formatPrice(report.sales), "Endirimlərdən sonra, çatdırılmasız"],
    ["Sifariş", formatCount(report.orders), "Ödənilmiş sifarişlər"],
    ["Orta sifariş", formatPrice(report.averageOrder), "Bir sifarişə düşən satış"],
    ["Geri qaytarılıb", formatPrice(report.refundedGoods), "Bu dövrdə qaytarılan məhsul pulu"],
    ["Kartla ödənilib", formatPrice(report.paidByCard), "Çatdırılma ilə, bonus və sertifikatsız"],
    ["Çatdırılma haqqı", formatPrice(report.deliveryFees), "Satışa daxil deyil"],
    [
      "Onlayn sertifikat",
      formatPrice(report.certificates.amount),
      `Satışa daxil deyil, ${formatCount(report.certificates.count)} alış`,
    ],
    ["Sertifikat geri qaytarması", formatPrice(report.certificates.refunded), "Bu dövrdə karta qaytarılıb"],
  ] as const;
  return (
    <dl className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {tiles.map(([label, value, hint]) => (
        <div key={label} className="border-border bg-card flex flex-col gap-1 rounded-lg border p-4">
          <dt className="text-muted-foreground font-bold">{label}</dt>
          <dd className="text-2xl font-bold">{value}</dd>
          <dd className="text-muted-foreground text-xs">{hint}</dd>
        </div>
      ))}
    </dl>
  );
}

function CustomerGroup({ label, hint, group }: { label: string; hint: string; group: CustomerSales }) {
  return (
    <div>
      <dt className="text-muted-foreground font-bold">{label}</dt>
      <dd className="text-2xl font-bold">{formatCount(group.customers)}</dd>
      <dd>{`${formatCount(group.orders)} sifariş, ${formatPrice(group.sales)}`}</dd>
      <dd className="text-muted-foreground text-xs">{hint}</dd>
    </div>
  );
}

export function SalesSummary({ period }: { period: Period }) {
  const { data, error, isFetching, refetch } = useGetSalesReportQuery(period, { refetchOnMountOrArgChange: true });
  if (error) return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;
  if (!data) return <Skeleton className="h-96 w-full" />;

  function save(name: string, rows: ReturnType<typeof salesCsv>) {
    downloadCsv(`${name}-${data?.from}-${data?.to}.csv`, toCsv(rows));
  }

  return (
    <div aria-busy={isFetching} className={cn("flex flex-col gap-4", isFetching && "opacity-60")}>
      <Tiles report={data} />
      <div className="grid items-start gap-4 xl:grid-cols-[3fr_1fr]">
        <FormSection title="Satış">
          <SalesChart report={data} />
          <div>
            <ExportButton onClick={() => save("satis", salesCsv(data))} />
          </div>
        </FormSection>
        <FormSection title="Müştərilər">
          <dl className="flex flex-col gap-4">
            <CustomerGroup label="Yeni" hint="İlk sifarişi bu dövrdədir" group={data.newCustomers} />
            <CustomerGroup label="Qayıdan" hint="Əvvəllər də sifariş verib" group={data.returningCustomers} />
          </dl>
          <div>
            <ExportButton onClick={() => save("musteriler", customersCsv(data))} />
          </div>
        </FormSection>
      </div>
    </div>
  );
}
