"use client";

import { useLocale, useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";

import { AssistantReply } from "@/components/store/assistant-answer";
import { MessageForm } from "@/components/store/message-form";
import { backend, statusOf } from "@/lib/api/browser";
import type { AssistantAnswer } from "@/lib/api/support";

type Exchange = { id: number; question: string; answer: AssistantAnswer };

async function ask(question: string, locale: string): Promise<AssistantAnswer> {
  const send = () => backend<AssistantAnswer>("/support/assistant", { method: "POST", body: { question }, locale });
  try {
    return await send();
  } catch (error) {
    if (statusOf(error) !== 401) throw error;
    return send();
  }
}

export function Assistant({ onHandover }: { onHandover: (question: string) => void }) {
  const t = useTranslations("support");
  const locale = useLocale();
  const [question, setQuestion] = useState("");
  const [exchanges, setExchanges] = useState<Exchange[]>([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = log.current;
    const latest = element?.querySelector<HTMLElement>("li[data-exchange]:last-child");
    if (element && latest) element.scrollTop = latest.offsetTop - element.offsetTop;
  }, [exchanges]);

  async function send() {
    const asked = question.trim();
    setPending(true);
    setError(null);
    try {
      const answer = await ask(asked, locale);
      setExchanges((previous) => [...previous, { id: previous.length, question: asked, answer }]);
      setQuestion("");
    } catch (failure) {
      setError(statusOf(failure) === 429 ? t("tooMany") : t("askFailed"));
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="cel space-y-5 bg-paper p-5 sm:p-6">
      <div>
        <h2 className="display text-4xl sm:text-5xl">{t("assistantTitle")}</h2>
        <p className="mt-3 font-medium">{t("assistantText")}</p>
      </div>
      <div
        ref={log}
        role="log"
        aria-label={t("assistantTitle")}
        tabIndex={exchanges.length > 0 ? 0 : undefined}
        className={exchanges.length > 0 ? "max-h-[60vh] overflow-y-auto rounded-cel bg-mist p-4" : undefined}
      >
        <ol className="space-y-6">
          {exchanges.map(({ id, question: asked, answer }) => (
            <li key={id} data-exchange className="space-y-3">
              <p className="ml-auto w-fit max-w-[85%] rounded-cel border-2 border-ink bg-sun px-4 py-2 font-bold wrap-anywhere">
                {asked}
              </p>
              <div className="max-w-[95%] rounded-cel border-2 border-ink bg-paper p-4">
                <AssistantReply answer={answer} onHandover={() => onHandover(asked)} />
              </div>
            </li>
          ))}
        </ol>
      </div>
      <MessageForm
        label={t("question")}
        action={t("ask")}
        pendingLabel={t("asking")}
        value={question}
        onChange={setQuestion}
        onSend={send}
        pending={pending}
        maxLength={500}
        error={error}
      />
    </section>
  );
}
