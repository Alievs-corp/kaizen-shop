import { SearchStatus } from "iconsax-reactjs";
import Link from "next/link";

import { EmptyState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";

export default function PanelNotFound() {
  return (
    <EmptyState
      icon={SearchStatus}
      title="Səhifə tapılmadı"
      action={
        <Button asChild variant="outline">
          <Link href="/admin">İdarə panelinə qayıt</Link>
        </Button>
      }
    />
  );
}
