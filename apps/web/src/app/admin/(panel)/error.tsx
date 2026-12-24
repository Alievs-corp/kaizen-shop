"use client";

import { ErrorState } from "@/components/admin/states";

export default function PanelError({ retry }: { error: unknown; retry: () => void }) {
  return <ErrorState message="Səhifəni göstərmək mümkün olmadı." onRetry={() => retry()} />;
}
