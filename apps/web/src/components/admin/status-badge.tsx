import { Badge } from "@/components/ui/badge";
import { accountStatusLabels, type AccountStatus } from "@/lib/admin/accounts";
import { broadcastStatusLabels, type BroadcastStatus } from "@/lib/admin/broadcasts";
import { orderStatusLabels } from "@/lib/admin/orders";
import { conversationStatusLabels, type ConversationStatus } from "@/lib/admin/support";
import { lowStockLimit, productStatusLabels } from "@/lib/admin/products";
import { productRequestStatusLabels } from "@/lib/admin/product-requests";
import { submissionStatusLabels } from "@/lib/admin/quests";
import { reviewStatusLabels } from "@/lib/admin/reviews";
import { sellerActivityLabels } from "@/lib/admin/sellers";
import type { SubmissionStatus } from "@/lib/admin/activity-types";
import type { ProductStatus } from "@/lib/admin/types";
import type { OrderStatus, ProductRequestStatus, ReviewStatus } from "@/lib/api/types";

const productVariants = { DRAFT: "warning", ACTIVE: "success", ARCHIVED: "neutral" } as const;

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return <Badge variant={productVariants[status]}>{productStatusLabels[status]}</Badge>;
}

const conversationVariants = { OPEN: "warning", WAITING: "success", CLOSED: "neutral" } as const;

export function ConversationStatusBadge({ status }: { status: ConversationStatus }) {
  return <Badge variant={conversationVariants[status]}>{conversationStatusLabels[status]}</Badge>;
}

const orderVariants = {
  PENDING_PAYMENT: "neutral",
  PAID: "warning",
  PREPARING: "warning",
  SHIPPED: "success",
  READY: "success",
  COMPLETED: "success",
  CANCELLED: "danger",
  EXPIRED: "neutral",
  REFUNDED: "danger",
} as const;

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge variant={orderVariants[status]}>{orderStatusLabels[status]}</Badge>;
}

const broadcastVariants = { DRAFT: "neutral", SENDING: "warning", SENT: "success", CANCELLED: "danger" } as const;

export function BroadcastStatusBadge({ status }: { status: BroadcastStatus }) {
  return <Badge variant={broadcastVariants[status]}>{broadcastStatusLabels[status]}</Badge>;
}

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  return <Badge variant={status === "ACTIVE" ? "success" : "danger"}>{accountStatusLabels[status]}</Badge>;
}

export function SellerActivityBadge({ active }: { active: boolean }) {
  return (
    <Badge variant={active ? "success" : "danger"}>{sellerActivityLabels[active ? "ACTIVE" : "INACTIVE"]}</Badge>
  );
}

export function VisibilityBadge({ active }: { active: boolean }) {
  return <Badge variant={active ? "success" : "neutral"}>{active ? "Aktiv" : "Gizli"}</Badge>;
}

export function StockBadge({ stock }: { stock: number }) {
  if (stock <= 0) return <Badge variant="danger">Bitib</Badge>;
  if (stock <= lowStockLimit) return <Badge variant="warning">Az qalıb</Badge>;
  return null;
}

const requestVariants = { PENDING: "warning", APPROVED: "success", REJECTED: "danger", FULFILLED: "neutral" } as const;

export function ProductRequestStatusBadge({ status }: { status: ProductRequestStatus }) {
  return <Badge variant={requestVariants[status]}>{productRequestStatusLabels[status]}</Badge>;
}

const reviewVariants = { PENDING: "warning", APPROVED: "success", REJECTED: "danger" } as const;

export function SubmissionStatusBadge({ status }: { status: SubmissionStatus }) {
  return <Badge variant={reviewVariants[status]}>{submissionStatusLabels[status]}</Badge>;
}

export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  return <Badge variant={reviewVariants[status]}>{reviewStatusLabels[status]}</Badge>;
}
