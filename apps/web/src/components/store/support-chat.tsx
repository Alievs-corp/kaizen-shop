"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { MessageForm } from "@/components/store/message-form";
import { SupportThread } from "@/components/store/support-thread";
import { TransitionLink } from "@/components/store/transition-link";
import { useBackend } from "@/hooks/use-backend";
import { backend, statusOf } from "@/lib/api/browser";
import type { Conversation } from "@/lib/api/support";
import type { Page } from "@/lib/api/types";
import { formatDateTime } from "@/lib/dates";

const startNew = "new";

function NewConversation({
  draft,
  onDraft,
  onStarted,
}: {
  draft: string;
  onDraft: (text: string) => void;
  onStarted: (conversation: Conversation) => void;
}) {
  const t = useTranslations("support");
  const locale = useLocale();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setPending(true);
    setError(null);
    try {
      const body = { text: draft.trim() };
      onStarted(await backend<Conversation>("/support/conversations", { method: "POST", body, locale }));
    } catch (failure) {
      setError(statusOf(failure) === 429 ? t("tooMany") : t("sendFailed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <MessageForm
      multiline
      label={t("firstMessage")}
      action={t("send")}
      pendingLabel={t("sending")}
      value={draft}
      onChange={onDraft}
      onSend={send}
      pending={pending}
      maxLength={2000}
      error={error}
    />
  );
}

export function SupportChat({
  draft,
  onDraft,
  selected,
  onSelect,
}: {
  draft: string;
  onDraft: (text: string) => void;
  selected: string | null;
  onSelect: (id: string) => void;
}) {
  const t = useTranslations("support");
  const { data, failure, loading, reload } = useBackend<Page<Conversation>>("/support/conversations?size=20", 20_000);

  if (failure === 401) {
    return (
      <div className="space-y-4">
        <p className="font-medium">{t("guest")}</p>
        <TransitionLink href="/contact" className="btn btn-paper" transitionLabel="トーク">
          {t("toContact")}
        </TransitionLink>
      </div>
    );
  }
  if (loading) return <div className="h-48 animate-pulse rounded-cel bg-mist" aria-busy="true" />;
  if (!data) {
    return (
      <div className="space-y-4">
        <p role="alert" className="font-bold">
          {t("loadFailed")}
        </p>
        <button type="button" onClick={reload} className="btn btn-sun">
          {t("retry")}
        </button>
      </div>
    );
  }

  const conversations = data.content;
  const current =
    selected === startNew
      ? undefined
      : (conversations.find((conversation) => conversation.id === selected) ?? conversations[0]);

  return (
    <div className="space-y-6">
      {conversations.length > 0 && (
        <div role="group" aria-label={t("conversations")} className="flex flex-wrap gap-3">
          {conversations.map((conversation) => {
            const chosen = conversation.id === current?.id;
            return (
              <button
                key={conversation.id}
                type="button"
                aria-current={chosen}
                onClick={() => onSelect(conversation.id)}
                className="chip min-h-11 max-w-full cursor-pointer"
              >
                {formatDateTime(conversation.createdAt)}
                {conversation.unreadCount > 0 && !chosen && (
                  <span className="rounded-full bg-sakura px-2 text-ink">
                    {t("unread", { count: conversation.unreadCount })}
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            aria-current={!current}
            onClick={() => onSelect(startNew)}
            className="chip min-h-11 cursor-pointer"
          >
            {t("newConversation")}
          </button>
        </div>
      )}
      {current ? (
        <SupportThread key={current.id} conversation={current} onChange={reload} />
      ) : (
        <NewConversation
          draft={draft}
          onDraft={onDraft}
          onStarted={(conversation) => {
            onDraft("");
            onSelect(conversation.id);
            reload();
          }}
        />
      )}
    </div>
  );
}
