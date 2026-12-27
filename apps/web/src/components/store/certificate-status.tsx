import { useTranslations } from "next-intl";

import type { CertificateState } from "@/lib/certificates";
import { cn } from "@/lib/utils";

const tones: Record<CertificateState, string> = {
  waiting: "bg-sun",
  ready: "bg-mint",
  empty: "bg-mist-deep",
  expired: "bg-mist-deep",
  off: "bg-mist-deep",
  refunding: "bg-sun",
  refunded: "bg-mist-deep",
};

export function certificateTone(state: CertificateState): string {
  return tones[state];
}

export function CertificateStatus({ state }: { state: CertificateState }) {
  const t = useTranslations("certificates");
  return (
    <span className={cn("rounded-full border-2 border-ink px-3 py-0.5 text-sm font-extrabold", tones[state])}>
      {t(`state.${state}`)}
    </span>
  );
}
