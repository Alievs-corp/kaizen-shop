import { Danger, type Icon } from "iconsax-reactjs";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

export function EmptyState({
  title,
  children,
  action,
  icon: IconComponent,
}: {
  title: ReactNode;
  children?: ReactNode;
  action?: ReactNode;
  icon?: Icon;
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border-2 border-dashed border-input bg-card px-6 py-10 text-center">
      {IconComponent ? <IconComponent variant="Bulk" className="size-10 text-cobalt" aria-hidden="true" /> : null}
      <p className="text-base font-bold">{title}</p>
      {children ? <div className="max-w-md text-muted-foreground">{children}</div> : null}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: ReactNode; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-lg border-2 border-destructive bg-card px-6 py-8 text-center">
      <Danger variant="Bulk" className="size-10 text-destructive" aria-hidden="true" />
      <p className="max-w-md font-bold">{message}</p>
      {onRetry ? (
        <Button variant="outline" onClick={onRetry}>
          Yenidən cəhd et
        </Button>
      ) : null}
    </div>
  );
}
