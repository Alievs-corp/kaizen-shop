"use client";

import { DocumentDownload, Refresh2 } from "iconsax-reactjs";

import { Button } from "@/components/ui/button";

export function ExportButton({
  onClick,
  pending = false,
  disabled = false,
}: {
  onClick: () => void;
  pending?: boolean;
  disabled?: boolean;
}) {
  return (
    <Button variant="outline" onClick={onClick} disabled={pending || disabled}>
      {pending ? <Refresh2 className="animate-spin" /> : <DocumentDownload />}
      CSV ixrac
    </Button>
  );
}
