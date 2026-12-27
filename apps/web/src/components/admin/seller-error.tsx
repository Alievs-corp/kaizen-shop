import { Lock1 } from "iconsax-reactjs";

import { describeSellerError, inactiveSellerText, isSellerInactive } from "@/lib/admin/seller-area";

import { EmptyState, ErrorState } from "./states";

export function SellerError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  if (isSellerInactive(error)) {
    return (
      <EmptyState icon={Lock1} title="Satıcı hesabınız aktiv deyil">
        {inactiveSellerText}
      </EmptyState>
    );
  }
  return <ErrorState message={describeSellerError(error)} onRetry={onRetry} />;
}
