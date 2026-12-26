"use client";

import { useState, type ReactNode } from "react";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";

export function FormSheet({
  title,
  description,
  dirty = false,
  busy = false,
  footer,
  children,
  onClose,
}: {
  title: ReactNode;
  description: ReactNode;
  dirty?: boolean;
  busy?: boolean;
  footer?: ReactNode;
  children: ReactNode;
  onClose: () => void;
}) {
  const [leaving, setLeaving] = useState(false);
  useUnsavedChanges(dirty);

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (open || busy) return;
        if (dirty) setLeaving(true);
        else onClose();
      }}
    >
      <SheetContent className="w-full sm:max-w-xl">
        <div className="border-border flex flex-col gap-1 border-b p-5 pr-14">
          <SheetTitle className="text-lg break-words">{title}</SheetTitle>
          <SheetDescription>{description}</SheetDescription>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5">{children}</div>
        {footer ? (
          <div className="border-border flex flex-wrap justify-end gap-2 border-t p-5">{footer}</div>
        ) : null}
        {leaving ? (
          <ConfirmDialog
            title="Dəyişikliklər saxlanılmasın?"
            description="Bağlasanız, yazdıqlarınız itəcək."
            confirmLabel="Saxlamadan bağla"
            destructive
            onClose={() => setLeaving(false)}
            onConfirm={async () => {
              onClose();
              return null;
            }}
          />
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
