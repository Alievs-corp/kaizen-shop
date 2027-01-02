"use client";

import { ArrowLeft2, ArrowRight2 } from "iconsax-reactjs";
import { useState } from "react";
import { toast } from "sonner";

import { ExportButton } from "@/components/admin/export-button";
import { FormAlert, FormField, TextField, useZodForm } from "@/components/admin/form";
import { FormSheet } from "@/components/admin/form-sheet";
import { ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useCsvExport } from "@/hooks/use-csv-export";
import { fieldOf } from "@/lib/admin/activity";
import { describeError } from "@/lib/admin/api/errors";
import { loyaltyApi, useAdjustBonusesMutation, useGetBonusEntriesQuery } from "@/lib/admin/api/loyalty";
import { contactOf, formatDateTime } from "@/lib/admin/format";
import {
  adjustmentFormSchema,
  adjustmentPayload,
  bonusEntryCsv,
  bonusKindLabels,
  maxNote,
  type AdminBonusEntry,
  type BonusCustomer,
} from "@/lib/admin/loyalty";
import { conflictText, saveConflict, showSaveError } from "@/lib/admin/save-errors";
import { useAppDispatch } from "@/lib/admin/store";
import { formatChange } from "@/lib/loyalty";
import { formatAmount } from "@/lib/money";
import { cn } from "@/lib/utils";

const entriesPerPage = 10;

const emptyAdjustment = { amount: "", note: "" };

function EntryRow({ entry }: { entry: AdminBonusEntry }) {
  return (
    <li className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="font-bold">{bonusKindLabels[entry.kind]}</p>
        <p className="text-muted-foreground text-xs tabular-nums">
          {[formatDateTime(entry.createdAt), entry.actorName].filter(Boolean).join(", ")}
        </p>
        {entry.note ? <p className="mt-1 break-words whitespace-pre-line">{entry.note}</p> : null}
      </div>
      <div className="shrink-0 text-right tabular-nums">
        <p className={cn("font-bold", entry.amount.startsWith("-") && "text-destructive")}>
          {formatChange(entry.amount)}
        </p>
        <p className="text-muted-foreground text-xs">Qalıq: {formatAmount(entry.balanceAfter)}</p>
      </div>
    </li>
  );
}

function Entries({ customer }: { customer: BonusCustomer }) {
  const dispatch = useAppDispatch();
  const [page, setPage] = useState(0);
  const { userId } = customer;
  const { data, error, isFetching, refetch } = useGetBonusEntriesQuery(
    { userId, page, size: entriesPerPage },
    { refetchOnMountOrArgChange: true },
  );
  const { exporting, exportCsv } = useCsvExport(
    "bonus-hereketleri",
    (next, size) =>
      dispatch(
        loyaltyApi.endpoints.getBonusEntries.initiate(
          { userId, page: next, size },
          { subscribe: false, forceRefetch: true },
        ),
      ).unwrap(),
    bonusEntryCsv,
  );

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">Bonus hərəkətləri</h3>
        <ExportButton onClick={exportCsv} pending={exporting} disabled={!data?.totalElements} />
      </div>
      {error ? <ErrorState message={describeError(error)} onRetry={() => refetch()} /> : null}
      {!data && !error ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
          <Skeleton className="h-10" />
        </div>
      ) : null}
      {data && !error && data.totalElements === 0 ? (
        <p className="text-muted-foreground">Bu müştərinin hələ bonus hərəkəti yoxdur.</p>
      ) : null}
      {data && !error && data.totalElements > 0 ? (
        <>
          <ul className={cn("divide-border flex flex-col divide-y", isFetching && "opacity-60")}>
            {data.content.map((entry) => (
              <EntryRow key={entry.id} entry={entry} />
            ))}
          </ul>
          {data.totalPages > 1 ? (
            <div className="flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Əvvəlki səhifə"
                disabled={page === 0 || isFetching}
                onClick={() => setPage(page - 1)}
              >
                <ArrowLeft2 />
              </Button>
              <span className="min-w-14 text-center tabular-nums" aria-live="polite">
                {page + 1} / {data.totalPages}
              </span>
              <Button
                variant="outline"
                size="icon-sm"
                aria-label="Növbəti səhifə"
                disabled={page + 1 >= data.totalPages || isFetching}
                onClick={() => setPage(page + 1)}
              >
                <ArrowRight2 />
              </Button>
            </div>
          ) : null}
        </>
      ) : null}
    </section>
  );
}

export function AccountSheet({
  customer,
  canManage,
  onClose,
}: {
  customer: BonusCustomer;
  canManage: boolean;
  onClose: () => void;
}) {
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [formError, setFormError] = useState<string | null>(null);
  const [adjust] = useAdjustBonusesMutation();
  const form = useZodForm(adjustmentFormSchema, { defaultValues: emptyAdjustment });
  const { isDirty, isSubmitting } = form.formState;
  const { data: latest } = useGetBonusEntriesQuery({
    userId: customer.userId,
    page: 0,
    size: entriesPerPage,
  });
  const balance = latest ? (latest.content[0]?.balanceAfter ?? "0") : null;

  const onSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    try {
      const standing = await adjust({
        userId: customer.userId,
        body: adjustmentPayload(values, requestId),
      }).unwrap();
      form.reset(emptyAdjustment);
      setRequestId(crypto.randomUUID());
      toast.success(`Düzəliş yazıldı. Yeni balans: ${formatAmount(standing.balance)}.`);
    } catch (error) {
      const conflict = saveConflict(error, "Reference already used");
      if (conflict === "written") {
        setRequestId(crypto.randomUUID());
        setFormError(
          "Əvvəlki göndəriş artıq yazılıb. Aşağıdakı hərəkətlərə baxın və yalnız lazım olsa yenidən göndərin.",
        );
        return;
      }
      setFormError(
        conflict === "retry" ? conflictText : showSaveError(error, form.setError, fieldOf(values)),
      );
    }
  });

  return (
    <FormSheet
      title={customer.name || contactOf(customer) || "Adsız müştəri"}
      description={[contactOf(customer), balance === null ? null : `balans: ${formatAmount(balance)} bonus`]
        .filter(Boolean)
        .join(", ")}
      dirty={isDirty}
      busy={isSubmitting}
      onClose={onClose}
    >
      {canManage ? (
        <form
          onSubmit={onSubmit}
          noValidate
          className="border-border flex flex-col gap-4 rounded-lg border p-4"
        >
          <h3 className="font-bold">Əl ilə düzəliş</h3>
          <FormAlert message={formError} />
          <TextField
            control={form.control}
            name="amount"
            label="Bonus"
            hint="Bonusu azaltmaq üçün qarşısına mənfi işarə qoyun. Balans mənfi ola bilməz."
            required
            autoComplete="off"
          />
          <FormField
            control={form.control}
            name="note"
            label="Səbəb"
            hint="Yalnız əməkdaşlar görür."
            required
            render={({ field, id, invalid, describedBy }) => (
              <Textarea
                {...field}
                id={id}
                rows={2}
                maxLength={maxNote}
                aria-invalid={invalid}
                aria-describedby={describedBy}
              />
            )}
          />
          <Button type="submit" className="self-start" disabled={isSubmitting}>
            {isSubmitting ? "Yazılır" : "Düzəlişi yaz"}
          </Button>
        </form>
      ) : null}
      <Entries customer={customer} />
    </FormSheet>
  );
}
