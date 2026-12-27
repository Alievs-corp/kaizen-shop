import { bakuParts } from "@/lib/dates";
import { qepikOf } from "@/lib/money";

import type { CsvValue } from "./csv";
import { dateStamp } from "./format";

export type Period = { from: string; to: string };

export type ReportStep = "DAY" | "MONTH";

export type SalesPoint = { date: string; orders: number; sales: string };

export type CustomerSales = { customers: number; orders: number; sales: string };

export type SalesReport = Period & {
  step: ReportStep;
  orders: number;
  sales: string;
  averageOrder: string;
  deliveryFees: string;
  paidByCard: string;
  refundedGoods: string;
  certificates: { count: number; amount: string; refunded: string };
  newCustomers: CustomerSales;
  returningCustomers: CustomerSales;
  points: SalesPoint[];
};

export type ProductRow = {
  productId: string;
  name: string;
  categoryName: string | null;
  orders: number;
  quantity: number;
  sales: string;
};

export type CategoryRow = { categoryId: string; name: string; products: number; quantity: number; sales: string };

export type PlaceRow = { id: string; kind: "BRANCH" | "DELIVERY"; name: string; orders: number; sales: string };

export type CampaignRow = {
  campaignId: string;
  name: string | null;
  orders: number;
  quantity: number;
  discount: string;
  sales: string;
};

export type PromoRow = { code: string; orders: number; customers: number; discount: string; sales: string };

export type DemandRow = {
  productId: string;
  name: string;
  categoryName: string;
  favourites: number;
  stockAlerts: number;
};

export const placeKindLabels: Record<PlaceRow["kind"], string> = { BRANCH: "Filial", DELIVERY: "Çatdırılma" };

const day = 86_400_000;

export const maxPeriodDays = 366;

export const presets = [
  { days: 7, label: "7 gün" },
  { days: 30, label: "30 gün" },
  { days: 90, label: "90 gün" },
  { days: 365, label: "1 il" },
] as const;

export function lastDays(count: number, today: string): Period {
  return { from: dateStamp(new Date(Date.parse(`${today}T12:00:00+04:00`) - (count - 1) * day)), to: today };
}

export function periodProblem({ from, to }: Period): string | null {
  const start = Date.parse(from);
  const end = Date.parse(to);
  if (Number.isNaN(start) || Number.isNaN(end)) return "Hər iki tarixi seçin.";
  if (start > end) return "Başlanğıc günü son gündən sonra ola bilməz.";
  if ((end - start) / day + 1 > maxPeriodDays) return `Hesabat ən çox ${maxPeriodDays} günü əhatə edir.`;
  return null;
}

const months = ["yan", "fev", "mar", "apr", "may", "iyn", "iyl", "avq", "sen", "okt", "noy", "dek"];

export function pointLabel(date: string, step: ReportStep): string {
  const { day: dayOfMonth, month, year } = bakuParts(new Date(`${date}T12:00:00+04:00`));
  const name = months[Number(month) - 1] ?? month;
  return step === "DAY" ? `${Number(dayOfMonth)} ${name}` : `${name} ${year}`;
}

export type Scale = { top: number; ticks: number[] };

export function amountScale(amounts: readonly string[]): Scale {
  const highest = Math.max(1, ...amounts.map((amount) => Number(qepikOf(amount)) / 100));
  const rough = highest / 4;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = Math.max(1, ([1, 2, 5, 10].find((factor) => factor * magnitude >= rough) ?? 10) * magnitude);
  const count = Math.ceil(highest / step);
  return { top: count * step, ticks: Array.from({ length: count + 1 }, (_, index) => index * step) };
}

export function shareOf(amount: string, top: number): number {
  return top <= 0 ? 0 : (Number(qepikOf(amount)) / 100 / top) * 100;
}

export function highestSales(rows: readonly { sales: string }[]): number {
  return Math.max(0, ...rows.map((row) => Number(qepikOf(row.sales)) / 100));
}

export function labelEvery(count: number, room = 10): number {
  return Math.max(1, Math.ceil(count / room));
}

export function salesCsv(report: SalesReport): CsvValue[][] {
  return [
    [report.step === "DAY" ? "Gün" : "Ay", "Sifariş", "Satış (AZN)"],
    ...report.points.map((point) => [point.date, point.orders, point.sales]),
    ["Cəmi", report.orders, report.sales],
  ];
}

export function customersCsv(report: SalesReport): CsvValue[][] {
  const line = (label: string, group: CustomerSales) => [label, group.customers, group.orders, group.sales];
  return [
    ["Müştərilər", "Say", "Sifariş", "Satış (AZN)"],
    line("Yeni", report.newCustomers),
    line("Qayıdan", report.returningCustomers),
  ];
}

export function productsCsv(rows: readonly ProductRow[]): CsvValue[][] {
  return [
    ["Məhsul", "Kateqoriya", "Sifariş", "Ədəd", "Satış (AZN)"],
    ...rows.map((row) => [row.name, row.categoryName, row.orders, row.quantity, row.sales]),
  ];
}

export function categoriesCsv(rows: readonly CategoryRow[]): CsvValue[][] {
  return [
    ["Kateqoriya", "Satılan məhsul növü", "Ədəd", "Satış (AZN)"],
    ...rows.map((row) => [row.name, row.products, row.quantity, row.sales]),
  ];
}

export function placesCsv(rows: readonly PlaceRow[]): CsvValue[][] {
  return [
    ["Yer", "Üsul", "Sifariş", "Satış (AZN)"],
    ...rows.map((row) => [row.name, placeKindLabels[row.kind], row.orders, row.sales]),
  ];
}

export function campaignName({ name }: Pick<CampaignRow, "name">): string {
  return name ?? "Silinmiş kampaniya";
}

export function campaignsCsv(rows: readonly CampaignRow[]): CsvValue[][] {
  return [
    ["Kampaniya", "Sifariş", "Ədəd", "Endirim (AZN)", "Satış (AZN)"],
    ...rows.map((row) => [campaignName(row), row.orders, row.quantity, row.discount, row.sales]),
  ];
}

export function promosCsv(rows: readonly PromoRow[]): CsvValue[][] {
  return [
    ["Promo kod", "Sifariş", "Müştəri", "Endirim (AZN)", "Satış (AZN)"],
    ...rows.map((row) => [row.code, row.orders, row.customers, row.discount, row.sales]),
  ];
}

export function demandCsv(rows: readonly DemandRow[]): CsvValue[][] {
  return [
    ["Məhsul", "Kateqoriya", "Seçilmişlərdə", "Stok gözləyən"],
    ...rows.map((row) => [row.name, row.categoryName, row.favourites, row.stockAlerts]),
  ];
}
