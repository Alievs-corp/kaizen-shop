"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useMemo, useRef, useState } from "react";

import { MessageForm } from "@/components/store/message-form";
import { useBackend } from "@/hooks/use-backend";
import { backend, statusOf } from "@/lib/api/browser";
import type { ChatMessage, Conversation } from "@/lib/api/support";
import type { Page } from "@/lib/api/types";
import { formatDateTime } from "@/lib/dates";
import { mergeMessages, nextOlderPage } from "@/lib/messages";
import { cn } from "@/lib/utils";

const pageSize = 50;

export function SupportThread({ conversation, onChange }: { conversation: Conversation; onChange: () => void }) {
  const t = useTranslations("support");
  const locale = useLocale();
  const address = `/support/conversations/${conversation.id}`;
  const { data, failure, reload } = useBackend<Page<ChatMessage>>(`${address}/messages?size=${pageSize}`, 5_000);
  const [extra, setExtra] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const messages = useMemo(() => mergeMessages(extra, data?.content ?? []), [extra, data]);
  const newest = messages.at(-1)?.id;
  const newestFromStaff = messages.findLast((message) => message.author === "STAFF")?.id;

  useEffect(() => {
    const element = scroller.current;
    if (newest && element) element.scrollTop = element.scrollHeight;
  }, [newest]);

  useEffect(() => {
    if (!newestFromStaff) return;
    backend(`${address}/read`, { method: "POST", body: { messageId: newestFromStaff }, locale })
      .then(onChange)
      .catch(() => undefined);
  }, [address, locale, newestFromStaff, onChange]);

  async function send() {
    setPending(true);
    setError(null);
    try {
      const sent = await backend<ChatMessage>(`${address}/messages`, {
        method: "POST",
        body: { text: text.trim() },
        locale,
      });
      setExtra((previous) => mergeMessages(previous, [sent]));
      setText("");
      onChange();
    } catch (problem) {
      setError(statusOf(problem) === 429 ? t("tooMany") : t("sendFailed"));
    } finally {
      setPending(false);
    }
  }

  async function loadOlder() {
    setLoadingOlder(true);
    try {
      const page = nextOlderPage(messages.length, pageSize);
      const older = await backend<Page<ChatMessage>>(`${address}/messages?size=${pageSize}&page=${page}`, { locale });
      setExtra((previous) => mergeMessages(mergeMessages(previous, messages), older.content));
    } catch {
      setError(t("loadFailed"));
    } finally {
      setLoadingOlder(false);
    }
  }

  return (
    <div className="space-y-5">
      {failure !== null && (
        <div role="alert" className="flex flex-wrap items-center gap-3 font-bold text-danger">
          {t("loadFailed")}
          <button type="button" onClick={reload} className="chip cursor-pointer text-ink">
            {t("retry")}
          </button>
        </div>
      )}
      <div
        ref={scroller}
        role="log"
        aria-label={t("messages")}
        aria-busy={!data && failure === null}
        tabIndex={0}
        className="max-h-[60vh] min-h-48 overflow-y-auto rounded-cel bg-mist p-4"
      >
        {data ? (
          <>
            {messages.length < data.totalElements && (
              <button
                type="button"
                onClick={loadOlder}
                disabled={loadingOlder}
                className="chip mx-auto mb-4 flex cursor-pointer"
              >
                {t("older")}
              </button>
            )}
            <ol className="flex flex-col gap-4">
              {messages.map((message) => {
                const own = message.author === "CUSTOMER";
                return (
                  <li key={message.id} className={cn("max-w-[85%]", own ? "self-end text-right" : "self-start")}>
                    <p
                      className={cn(
                        "w-fit rounded-cel border-2 border-ink px-4 py-2 text-left font-medium wrap-anywhere whitespace-pre-wrap",
                        own ? "ml-auto bg-sun" : "bg-paper",
                      )}
                    >
                      {message.text}
                    </p>
                    <p className="mt-1 text-xs font-bold text-ink-soft">
                      {own ? t("you") : t("staff")}
                      {" · "}
                      {formatDateTime(message.createdAt)}
                    </p>
                  </li>
                );
              })}
            </ol>
          </>
        ) : failure === null ? (
          <div className="space-y-4">
            <div className="h-12 w-2/3 animate-pulse rounded-cel bg-mist-deep" />
            <div className="ml-auto h-12 w-1/2 animate-pulse rounded-cel bg-mist-deep" />
          </div>
        ) : null}
      </div>
      {conversation.status === "CLOSED" && <p className="font-bold">{t("closed")}</p>}
      <MessageForm
        multiline
        label={t("message")}
        action={t("send")}
        pendingLabel={t("sending")}
        value={text}
        onChange={setText}
        onSend={send}
        pending={pending}
        maxLength={2000}
        error={error}
      />
    </div>
  );
}
