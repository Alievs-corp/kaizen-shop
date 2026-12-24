"use client";

import { Refresh2 } from "iconsax-reactjs";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { adminLogin, loginUrl } from "@/lib/admin/auth";

import { ErrorState } from "./states";

export function SessionRestore() {
  const router = useRouter();
  const started = useRef(false);
  const [failed, setFailed] = useState(false);

  const restore = useCallback(async () => {
    const response = await fetch("/api/backend/me", { cache: "no-store" }).catch(() => null);
    if (response?.ok) {
      router.refresh();
      return;
    }
    if (response?.status === 401) {
      window.location.assign(loginUrl(window.location.pathname + window.location.search));
      return;
    }
    setFailed(true);
  }, [router]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void restore();
  }, [restore]);

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-4">
      {failed ? (
        <ErrorState
          message="Sessiyanı yoxlamaq mümkün olmadı. Xidmət əlçatan olmaya bilər."
          onRetry={() => {
            setFailed(false);
            void restore();
          }}
        />
      ) : (
        <p role="status" className="flex items-center gap-2 font-bold">
          <Refresh2 className="size-5 animate-spin" />
          Sessiya yoxlanılır
        </p>
      )}
      <Button asChild variant="link">
        <a href={adminLogin}>Giriş səhifəsinə keç</a>
      </Button>
    </main>
  );
}
