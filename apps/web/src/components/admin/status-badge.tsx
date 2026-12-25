import { Badge } from "@/components/ui/badge";
import { broadcastStatusLabels, type BroadcastStatus } from "@/lib/admin/broadcasts";
import { lowStockLimit, productStatusLabels } from "@/lib/admin/products";
import { conversationStatusLabels, type ConversationStatus } from "@/lib/admin/support";
import type { ProductStatus } from "@/lib/admin/types";

const productVariants = { DRAFT: "warning", ACTIVE: "success", ARCHIVED: "neutral" } as const;

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return <Badge variant={productVariants[status]}>{productStatusLabels[status]}</Badge>;
}

const conversationVariants = { OPEN: "warning", WAITING: "success", CLOSED: "neutral" } as const;

export function ConversationStatusBadge({ status }: { status: ConversationStatus }) {
  return <Badge variant={conversationVariants[status]}>{conversationStatusLabels[status]}</Badge>;
}

const broadcastVariants = { DRAFT: "neutral", SENDING: "warning", SENT: "success", CANCELLED: "danger" } as const;

export function BroadcastStatusBadge({ status }: { status: BroadcastStatus }) {
  return <Badge variant={broadcastVariants[status]}>{broadcastStatusLabels[status]}</Badge>;
}

export function VisibilityBadge({ active }: { active: boolean }) {
  return <Badge variant={active ? "success" : "neutral"}>{active ? "Aktiv" : "Gizli"}</Badge>;
}

export function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) return <Badge variant="danger">Bitib</Badge>;
  if (stock <= lowStockLimit) return <Badge variant="warning">Az qalıb</Badge>;
  return null;
}
