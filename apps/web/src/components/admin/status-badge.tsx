import { Badge } from "@/components/ui/badge";
import { lowStockLimit, productStatusLabels } from "@/lib/admin/products";
import type { ProductStatus } from "@/lib/admin/types";

const productVariants = { DRAFT: "warning", ACTIVE: "success", ARCHIVED: "neutral" } as const;

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return <Badge variant={productVariants[status]}>{productStatusLabels[status]}</Badge>;
}

export function VisibilityBadge({ active }: { active: boolean }) {
  return <Badge variant={active ? "success" : "neutral"}>{active ? "Aktiv" : "Gizli"}</Badge>;
}

export function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) return <Badge variant="danger">Bitib</Badge>;
  if (stock <= lowStockLimit) return <Badge variant="warning">Az qalıb</Badge>;
  return null;
}
