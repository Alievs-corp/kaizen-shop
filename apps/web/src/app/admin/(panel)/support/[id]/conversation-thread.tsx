"use client";

import { Send2 } from "iconsax-reactjs";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { FormAlert, FormField, useZodForm } from "@/components/admin/form";
import { ErrorState } from "@/components/admin/states";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes";
import { describeError } from "@/lib/admin/api/errors";
import {
  useGetConversationMessagesQuery,
  useLazyGetConversationMessagesQuery,
  useReadConversationMutation,
  useReplyToConversationMutation,
} from "@/lib/admin/api/support";
import { formatDateTime } from "@/lib/admin/format";
import { personName, replySchema, type AdminMessage } from "@/lib/admin/support";
import { mergeMessages, nextOlderPage } from "@/lib/messages";
import { cn } from "@/lib/utils";

const pageSize = 100;

function Message({ message }: { message: AdminMessage }) {
  const own = message.author === "STAFF";
  return (
    <li className={cn("flex max-w-[85%] flex-col gap-1", own ? "items-end self-end" : "items-start self-start")}>
      <p
        className={cn(
          "rounded-lg border px-3 py-2 wrap-anywhere whitespace-pre-wrap",
          own ? "border-cobalt-deep bg-primary text-primary-foreground" : "border-mist-deep bg-mist",
        )}
      >
        {message.text}
      </p>
      <span className="text-xs text-muted-foreground">
        {[own ? personName(message.sender) : "", formatDateTime(message.createdAt)].filter(Boolean).join(" · ")}
      </span>
    </li>
  );
}

function ReplyForm({ id }: { id: string }) {
  const [reply] = useReplyToConversationMutation();
  const [formError, setFormError] = useState<string | null>(null);
  const form = useZodForm(replySchema, { defaultValues: { text: "" }, mode: "onSubmit" });
  const { isDirty, isSubmitting } = form.formState;
  useUnsavedChanges(isDirty);

  const onSubmit = form.handleSubmit(async ({ text }) => {
    setFormError(null);
    try {
      await reply({ id, text }).unwrap();
      form.reset();
    } catch (failure) {
      setFormError(describeError(failure));
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-3 border-t border-border p-4">
      <FormAlert message={formError} />
      <FormField
        control={form.control}
        name="text"
        label="Cavab"
        render={({ field, id: fieldId, invalid, describedBy }) => (
          <Textarea
            {...field}
            id={fieldId}
            readOnly={isSubmitting}
            aria-invalid={invalid}
            aria-describedby={describedBy}
            className="min-h-24"
          />
        )}
      />
      <Button type="submit" disabled={isSubmitting} className="self-end">
        <Send2 />
        {isSubmitting ? "Göndərilir" : "Göndər"}
      </Button>
    </form>
  );
}

export function ConversationThread({ id }: { id: string }) {
  const { data, error, refetch } = useGetConversationMessagesQuery(
    { id, page: 0, size: pageSize },
    { pollingInterval: 5_000, skipPollingIfUnfocused: true, refetchOnMountOrArgChange: true },
  );
  const [loadPage, { isFetching: loadingOlder }] = useLazyGetConversationMessagesQuery();
  const [markRead] = useReadConversationMutation();
  const [older, setOlder] = useState<AdminMessage[]>([]);
  const scroller = useRef<HTMLDivElement>(null);
  const messages = useMemo(() => mergeMessages(older, data?.content ?? []), [older, data]);
  const newest = messages.at(-1)?.id;
  const newestFromCustomer = messages.findLast((message) => message.author === "CUSTOMER")?.id;

  useEffect(() => {
    const element = scroller.current;
    if (newest && element) element.scrollTop = element.scrollHeight;
  }, [newest]);

  useEffect(() => {
    if (newestFromCustomer) void markRead({ id, messageId: newestFromCustomer });
  }, [id, newestFromCustomer, markRead]);

  async function loadOlder() {
    try {
      const page = await loadPage({ id, page: nextOlderPage(messages.length, pageSize), size: pageSize }).unwrap();
      setOlder(mergeMessages(messages, page.content));
    } catch (failure) {
      toast.error(describeError(failure));
    }
  }

  if (!data && error) return <ErrorState message={describeError(error)} onRetry={() => refetch()} />;

  return (
    <section aria-label="Mesajlar" className="flex flex-col rounded-lg border border-border bg-card">
      {data && error ? (
        <p role="alert" className="border-b border-destructive px-4 py-2 font-bold text-destructive">
          Yeni mesajlar yüklənmir. {describeError(error)}
        </p>
      ) : null}
      <div ref={scroller} tabIndex={0} className="max-h-[55vh] min-h-64 overflow-y-auto p-4" aria-busy={!data}>
        {data ? (
          <>
            {messages.length < data.totalElements ? (
              <div className="mb-4 flex justify-center">
                <Button variant="outline" size="sm" onClick={loadOlder} disabled={loadingOlder}>
                  Əvvəlki mesajlar
                </Button>
              </div>
            ) : null}
            <ol className="flex flex-col gap-3" aria-live="polite">
              {messages.map((message) => (
                <Message key={message.id} message={message} />
              ))}
            </ol>
          </>
        ) : (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="h-12 w-1/2 self-end" />
            <Skeleton className="h-12 w-3/5" />
          </div>
        )}
      </div>
      <ReplyForm id={id} />
    </section>
  );
}
