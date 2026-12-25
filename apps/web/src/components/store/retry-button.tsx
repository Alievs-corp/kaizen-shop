"use client";

import { useTransition } from "react";

import { useRouter } from "@/i18n/navigation";

export function RetryButton({ label }: { label: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => startTransition(() => router.refresh())}
      className="btn btn-sun"
    >
      {label}
    </button>
  );
}
