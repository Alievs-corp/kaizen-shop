"use client";

import { createColumnHelper } from "@tanstack/react-table";
import { useMemo, useState } from "react";

import type { DataTableColumn, DataTableFeatures } from "@/components/admin/data-table";
import { FilterSelect } from "@/components/admin/filter-select";
import {
  campaignName,
  campaignsCsv,
  categoriesCsv,
  demandCsv,
  highestSales,
  placeKindLabels,
  placesCsv,
  productsCsv,
  promosCsv,
  type CampaignRow,
  type CategoryRow,
  type DemandRow,
  type Period,
  type PlaceRow,
  type ProductRow,
  type PromoRow,
} from "@/lib/admin/analytics";
import {
  useGetCampaignReportQuery,
  useGetCategoryReportQuery,
  useGetDemandReportQuery,
  useGetPlaceReportQuery,
  useGetProductReportQuery,
  useGetPromoReportQuery,
} from "@/lib/admin/api/analytics";
import { formatCount } from "@/lib/admin/format";
import type { ListFields } from "@/lib/admin/list";
import { formatPrice, qepikOf } from "@/lib/money";

import { ReportTable, SalesBar } from "./report-table";

const fresh = { refetchOnMountOrArgChange: true };

const numeric = "text-right tabular-nums whitespace-nowrap";

function amount(value: string): number {
  return Number(qepikOf(value));
}

function helper<Row extends object>() {
  return createColumnHelper<DataTableFeatures, Row>();
}

const productColumn = helper<ProductRow>();
const categoryColumn = helper<CategoryRow>();
const placeColumn = helper<PlaceRow>();
const campaignColumn = helper<CampaignRow>();
const promoColumn = helper<PromoRow>();
const demandColumn = helper<DemandRow>();

const productFields: ListFields<ProductRow> = {
  search: (row) => [row.name, row.categoryName ?? ""],
  sort: {
    name: (row) => row.name,
    categoryName: (row) => row.categoryName ?? "",
    orders: (row) => row.orders,
    quantity: (row) => row.quantity,
    sales: (row) => amount(row.sales),
  },
};

export function ProductReport({ period }: { period: Period }) {
  const report = useGetProductReportQuery(period, fresh);
  const [category, setCategory] = useState("");
  const { data } = report;
  const top = highestSales(data ?? []);
  const categories = useMemo(
    () => [...new Set((data ?? []).flatMap((row) => row.categoryName ?? []))].map((name) => ({ value: name, label: name })),
    [data],
  );
  const rows = useMemo(
    () => (category ? data?.filter((row) => row.categoryName === category) : data),
    [data, category],
  );
  const columns = useMemo<DataTableColumn<ProductRow>[]>(
    () =>
      productColumn.columns([
        productColumn.accessor("name", {
          header: "Məhsul",
          meta: { label: "Məhsul" },
          enableHiding: false,
          cell: ({ row }) => <span className="font-bold break-words">{row.original.name}</span>,
        }),
        productColumn.accessor("categoryName", {
          header: "Kateqoriya",
          meta: { label: "Kateqoriya", className: "max-lg:hidden" },
          cell: ({ row }) => row.original.categoryName,
        }),
        productColumn.accessor("orders", {
          header: "Sifariş",
          meta: { label: "Sifariş", className: `${numeric} max-md:hidden` },
          cell: ({ row }) => formatCount(row.original.orders),
        }),
        productColumn.accessor("quantity", {
          header: "Ədəd",
          meta: { label: "Ədəd", className: numeric },
          cell: ({ row }) => formatCount(row.original.quantity),
        }),
        productColumn.accessor("sales", {
          header: "Satış",
          meta: { label: "Satış", className: numeric },
          cell: ({ row }) => <SalesBar amount={row.original.sales} top={top} />,
        }),
      ]),
    [top],
  );
  return (
    <ReportTable
      report={{ ...report, data: rows }}
      columns={columns}
      fields={productFields}
      getRowId={(row) => row.productId}
      sortBy="sales"
      file={`mehsullar-${period.from}-${period.to}`}
      csv={productsCsv}
      searchPlaceholder="Məhsul və ya kateqoriya üzrə axtar"
      note="Endirimlərdən sonrakı satış."
      toolbar={
        <FilterSelect
          label="Kateqoriya"
          allLabel="Bütün kateqoriyalar"
          value={category}
          options={categories}
          onChange={setCategory}
        />
      }
    />
  );
}

const categoryFields: ListFields<CategoryRow> = {
  search: (row) => [row.name],
  sort: {
    name: (row) => row.name,
    products: (row) => row.products,
    quantity: (row) => row.quantity,
    sales: (row) => amount(row.sales),
  },
};

export function CategoryReport({ period }: { period: Period }) {
  const report = useGetCategoryReportQuery(period, fresh);
  const top = highestSales(report.data ?? []);
  const columns = useMemo<DataTableColumn<CategoryRow>[]>(
    () =>
      categoryColumn.columns([
        categoryColumn.accessor("name", {
          header: "Kateqoriya",
          meta: { label: "Kateqoriya" },
          enableHiding: false,
          cell: ({ row }) => <span className="font-bold break-words">{row.original.name}</span>,
        }),
        categoryColumn.accessor("products", {
          header: "Məhsul növü",
          meta: { label: "Məhsul növü", className: `${numeric} max-md:hidden` },
          cell: ({ row }) => formatCount(row.original.products),
        }),
        categoryColumn.accessor("quantity", {
          header: "Ədəd",
          meta: { label: "Ədəd", className: numeric },
          cell: ({ row }) => formatCount(row.original.quantity),
        }),
        categoryColumn.accessor("sales", {
          header: "Satış",
          meta: { label: "Satış", className: numeric },
          cell: ({ row }) => <SalesBar amount={row.original.sales} top={top} />,
        }),
      ]),
    [top],
  );
  return (
    <ReportTable
      report={report}
      columns={columns}
      fields={categoryFields}
      getRowId={(row) => row.categoryId}
      sortBy="sales"
      file={`kateqoriyalar-${period.from}-${period.to}`}
      csv={categoriesCsv}
      searchPlaceholder="Kateqoriya üzrə axtar"
      note="Satış məhsulun indiki kateqoriyasına yazılır."
    />
  );
}

const placeFields: ListFields<PlaceRow> = {
  search: (row) => [row.name],
  sort: {
    name: (row) => row.name,
    kind: (row) => placeKindLabels[row.kind],
    orders: (row) => row.orders,
    sales: (row) => amount(row.sales),
  },
};

const kindOptions = [
  { value: "BRANCH", label: placeKindLabels.BRANCH },
  { value: "DELIVERY", label: placeKindLabels.DELIVERY },
] as const;

export function PlaceReport({ period }: { period: Period }) {
  const report = useGetPlaceReportQuery(period, fresh);
  const [kind, setKind] = useState<PlaceRow["kind"] | "">("");
  const { data } = report;
  const top = highestSales(data ?? []);
  const rows = useMemo(() => (kind ? data?.filter((row) => row.kind === kind) : data), [data, kind]);
  const columns = useMemo<DataTableColumn<PlaceRow>[]>(
    () =>
      placeColumn.columns([
        placeColumn.accessor("name", {
          header: "Yer",
          meta: { label: "Yer" },
          enableHiding: false,
          cell: ({ row }) => <span className="font-bold break-words">{row.original.name}</span>,
        }),
        placeColumn.accessor("kind", {
          header: "Üsul",
          meta: { label: "Üsul" },
          cell: ({ row }) => placeKindLabels[row.original.kind],
        }),
        placeColumn.accessor("orders", {
          header: "Sifariş",
          meta: { label: "Sifariş", className: numeric },
          cell: ({ row }) => formatCount(row.original.orders),
        }),
        placeColumn.accessor("sales", {
          header: "Satış",
          meta: { label: "Satış", className: numeric },
          cell: ({ row }) => <SalesBar amount={row.original.sales} top={top} />,
        }),
      ]),
    [top],
  );
  return (
    <ReportTable
      report={{ ...report, data: rows }}
      columns={columns}
      fields={placeFields}
      getRowId={(row) => row.id}
      sortBy="sales"
      file={`filiallar-${period.from}-${period.to}`}
      csv={placesCsv}
      searchPlaceholder="Filial və ya ərazi üzrə axtar"
      note="Filialdan götürülən və ünvana çatdırılan sifarişlər."
      toolbar={
        <FilterSelect label="Üsul" allLabel="Bütün üsullar" value={kind} options={kindOptions} onChange={setKind} />
      }
    />
  );
}

const campaignFields: ListFields<CampaignRow> = {
  search: (row) => [campaignName(row)],
  sort: {
    name: campaignName,
    orders: (row) => row.orders,
    quantity: (row) => row.quantity,
    discount: (row) => amount(row.discount),
    sales: (row) => amount(row.sales),
  },
};

export function CampaignReport({ period }: { period: Period }) {
  const report = useGetCampaignReportQuery(period, fresh);
  const top = highestSales(report.data ?? []);
  const columns = useMemo<DataTableColumn<CampaignRow>[]>(
    () =>
      campaignColumn.columns([
        campaignColumn.accessor("name", {
          header: "Kampaniya",
          meta: { label: "Kampaniya" },
          enableHiding: false,
          cell: ({ row }) => <span className="font-bold break-words">{campaignName(row.original)}</span>,
        }),
        campaignColumn.accessor("orders", {
          header: "Sifariş",
          meta: { label: "Sifariş", className: numeric },
          cell: ({ row }) => formatCount(row.original.orders),
        }),
        campaignColumn.accessor("quantity", {
          header: "Ədəd",
          meta: { label: "Ədəd", className: `${numeric} max-md:hidden` },
          cell: ({ row }) => formatCount(row.original.quantity),
        }),
        campaignColumn.accessor("discount", {
          header: "Endirim",
          meta: { label: "Endirim", className: numeric },
          cell: ({ row }) => formatPrice(row.original.discount),
        }),
        campaignColumn.accessor("sales", {
          header: "Satış",
          meta: { label: "Satış", className: numeric },
          cell: ({ row }) => <SalesBar amount={row.original.sales} top={top} />,
        }),
      ]),
    [top],
  );
  return (
    <ReportTable
      report={report}
      columns={columns}
      fields={campaignFields}
      getRowId={(row) => row.campaignId}
      sortBy="sales"
      file={`kampaniyalar-${period.from}-${period.to}`}
      csv={campaignsCsv}
      searchPlaceholder="Kampaniya üzrə axtar"
      note="Yalnız kampaniya endirimi ilə satılan məhsullar sayılır."
    />
  );
}

const promoFields: ListFields<PromoRow> = {
  search: (row) => [row.code],
  sort: {
    code: (row) => row.code,
    orders: (row) => row.orders,
    customers: (row) => row.customers,
    discount: (row) => amount(row.discount),
    sales: (row) => amount(row.sales),
  },
};

export function PromoReport({ period }: { period: Period }) {
  const report = useGetPromoReportQuery(period, fresh);
  const top = highestSales(report.data ?? []);
  const columns = useMemo<DataTableColumn<PromoRow>[]>(
    () =>
      promoColumn.columns([
        promoColumn.accessor("code", {
          header: "Kod",
          meta: { label: "Kod" },
          enableHiding: false,
          cell: ({ row }) => (
            <span translate="no" className="font-bold break-all">
              {row.original.code}
            </span>
          ),
        }),
        promoColumn.accessor("orders", {
          header: "Sifariş",
          meta: { label: "Sifariş", className: numeric },
          cell: ({ row }) => formatCount(row.original.orders),
        }),
        promoColumn.accessor("customers", {
          header: "Müştəri",
          meta: { label: "Müştəri", className: `${numeric} max-md:hidden` },
          cell: ({ row }) => formatCount(row.original.customers),
        }),
        promoColumn.accessor("discount", {
          header: "Endirim",
          meta: { label: "Endirim", className: numeric },
          cell: ({ row }) => formatPrice(row.original.discount),
        }),
        promoColumn.accessor("sales", {
          header: "Satış",
          meta: { label: "Satış", className: numeric },
          cell: ({ row }) => <SalesBar amount={row.original.sales} top={top} />,
        }),
      ]),
    [top],
  );
  return (
    <ReportTable
      report={report}
      columns={columns}
      fields={promoFields}
      getRowId={(row) => row.code}
      sortBy="sales"
      file={`promo-kodlar-${period.from}-${period.to}`}
      csv={promosCsv}
      searchPlaceholder="Kod üzrə axtar"
      note="Kodla verilən sifarişlərin bütün satışı."
    />
  );
}

const demandFields: ListFields<DemandRow> = {
  search: (row) => [row.name, row.categoryName],
  sort: {
    name: (row) => row.name,
    categoryName: (row) => row.categoryName,
    favourites: (row) => row.favourites,
    stockAlerts: (row) => row.stockAlerts,
  },
};

const demandColumns: DataTableColumn<DemandRow>[] = demandColumn.columns([
  demandColumn.accessor("name", {
    header: "Məhsul",
    meta: { label: "Məhsul" },
    enableHiding: false,
    cell: ({ row }) => <span className="font-bold break-words">{row.original.name}</span>,
  }),
  demandColumn.accessor("categoryName", {
    header: "Kateqoriya",
    meta: { label: "Kateqoriya", className: "max-lg:hidden" },
    cell: ({ row }) => row.original.categoryName,
  }),
  demandColumn.accessor("favourites", {
    header: "Seçilmişlərdə",
    meta: { label: "Seçilmişlərdə", className: numeric },
    cell: ({ row }) => formatCount(row.original.favourites),
  }),
  demandColumn.accessor("stockAlerts", {
    header: "Stok gözləyən",
    meta: { label: "Stok gözləyən", className: numeric },
    cell: ({ row }) => formatCount(row.original.stockAlerts),
  }),
]);

export function DemandReport() {
  return (
    <ReportTable
      report={useGetDemandReportQuery(undefined, fresh)}
      columns={demandColumns}
      fields={demandFields}
      getRowId={(row) => row.productId}
      sortBy="favourites"
      file="istek-siyahisi"
      csv={demandCsv}
      searchPlaceholder="Məhsul və ya kateqoriya üzrə axtar"
      note="Dövrdən asılı deyil: hazırda neçə müştərinin istədiyi. Yeni məhsul istəkləri «İstək siyahısı» bölməsindədir."
    />
  );
}
