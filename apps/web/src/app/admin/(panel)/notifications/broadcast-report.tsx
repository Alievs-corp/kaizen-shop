"use client";

import { Refresh2, StopCircle } from "iconsax-reactjs";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { FormSection } from "@/components/admin/form";
import { contentLocaleLabels, contentLocales } from "@/components/admin/locale-tabs";
import { PageHeader } from "@/components/admin/page-header";
import { BroadcastStatusBadge } from "@/components/admin/status-badge";
import { Button } from "@/components/ui/button";
import { useActOnBroadcastMutation } from "@/lib/admin/api/broadcasts";
import { describeError } from "@/lib/admin/api/errors";
import { broadcastName, channelLabels, type AdminBroadcast, type DeliveryCounts } from "@/lib/admin/broadcasts";
import { formatCount, formatDateTime } from "@/lib/admin/format";

const countLabels: { key: keyof DeliveryCounts; label: string; hint: string }[] = [
  { key: "total", label: "Alıcı", hint: "Göndəriş başlayanda razılığı olanlar" },
  { key: "sent", label: "Göndərilib", hint: "Mesaj qəbul edilib" },
  { key: "pending", label: "Gözləyir", hint: "Növbədədir" },
  { key: "skipped", label: "Ötürülüb", hint: "İmtina edib, hesabı bloklanıb və ya göndəriş dayandırılıb" },
  { key: "failed", label: "Getməyib", hint: "Mesaj göndərilməyib, yenidən cəhd etmək olar" },
  { key: "unconfirmed", label: "Təsdiqsiz", hint: "Xidmətdən cavab gəlməyib. İki dəfə getməsin deyə təkrarlanmır" },
];

export function BroadcastReport({ broadcast }: { broadcast: AdminBroadcast }) {
  const [stopping, setStopping] = useState(false);
  const [act, { isLoading }] = useActOnBroadcastMutation();

  async function retry() {
    try {
      await act({ id: broadcast.id, action: "retry" }).unwrap();
      toast.success("Getməyən mesajlar yenidən göndərilir.");
    } catch (error) {
      toast.error(describeError(error));
    }
  }

  async function stop() {
    try {
      await act({ id: broadcast.id, action: "cancel" }).unwrap();
    } catch (error) {
      return describeError(error);
    }
    toast.success("Göndəriş dayandırıldı.");
    return null;
  }

  const languages = contentLocales.filter((locale) => broadcast.text[locale]);

  return (
    <>
      <PageHeader
        title={broadcastName(broadcast)}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <BroadcastStatusBadge status={broadcast.status} />
            <span>{channelLabels[broadcast.channel]}</span>
            {broadcast.startedAt ? <span>Başlayıb: {formatDateTime(broadcast.startedAt)}</span> : null}
            {broadcast.finishedAt ? <span>Bitib: {formatDateTime(broadcast.finishedAt)}</span> : null}
          </span>
        }
        actions={
          <>
            {broadcast.status === "SENDING" ? (
              <Button variant="outline" className="text-destructive" onClick={() => setStopping(true)}>
                <StopCircle />
                Dayandır
              </Button>
            ) : null}
            {broadcast.status === "SENT" && broadcast.deliveries.failed > 0 ? (
              <Button onClick={retry} disabled={isLoading}>
                <Refresh2 />
                Getməyənləri təkrarla
              </Button>
            ) : null}
            <Button asChild variant="outline">
              <Link href="/admin/notifications">Siyahıya qayıt</Link>
            </Button>
          </>
        }
      />
      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-live="polite">
        {countLabels.map(({ key, label, hint }) => (
          <div key={key} className="rounded-lg border border-border bg-card p-4">
            <dt className="font-bold">{label}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums">{formatCount(broadcast.deliveries[key])}</dd>
            <dd className="mt-1 text-xs text-muted-foreground">{hint}</dd>
          </div>
        ))}
      </dl>
      {languages.length > 0 ? (
        <FormSection title="Mətn">
          {languages.map((locale) => (
            <div key={locale} lang={locale}>
              <h3 className="text-xs font-bold text-muted-foreground" lang="az">
                {contentLocaleLabels[locale]}
              </h3>
              {broadcast.title[locale] ? <p className="mt-1 font-bold break-words">{broadcast.title[locale]}</p> : null}
              <p className="mt-1 break-words whitespace-pre-wrap">{broadcast.text[locale]}</p>
            </div>
          ))}
        </FormSection>
      ) : null}
      {broadcast.product ? (
        <FormSection title="Məhsul">
          <Link
            href={`/admin/products/${broadcast.product.id}`}
            className="w-fit font-bold underline-offset-4 hover:underline"
          >
            {broadcast.product.name}
          </Link>
        </FormSection>
      ) : null}
      {stopping ? (
        <ConfirmDialog
          title="Göndəriş dayandırılsın?"
          description="Növbədə olan müştərilərə mesaj getməyəcək. Artıq gedənləri geri götürmək olmur və bu göndərişi davam etdirmək mümkün olmayacaq."
          confirmLabel="Dayandır"
          destructive
          onClose={() => setStopping(false)}
          onConfirm={stop}
        />
      ) : null}
    </>
  );
}
