import { useTranslations } from "next-intl";
import { useId, type Ref } from "react";

import { maxAnswer } from "@/lib/activity";

export type AnswerProblem = "answerMissing" | "answerLong";

export function AnswerField({
  ref,
  value,
  problem,
  onChange,
}: {
  ref?: Ref<HTMLTextAreaElement>;
  value: string;
  problem: AnswerProblem | null;
  onChange: (value: string) => void;
}) {
  const t = useTranslations("activity.entry");
  const id = useId();
  return (
    <div className="space-y-1.5">
      <label htmlFor={`${id}-answer`} className="block text-sm font-extrabold">
        {t("answer")}
      </label>
      <textarea
        ref={ref}
        id={`${id}-answer`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        maxLength={maxAnswer}
        rows={5}
        aria-invalid={problem !== null}
        aria-describedby={`${id}-count ${id}-problem`}
        className="field block rounded-cel py-3 aria-invalid:border-danger"
      />
      <p id={`${id}-count`} className="text-sm font-medium text-ink-soft">
        {t("answerCount", { count: String(value.length), max: String(maxAnswer) })}
      </p>
      <p id={`${id}-problem`} role="alert" className="w-fit rounded-cel bg-paper px-3 py-1 text-sm font-bold text-danger empty:hidden">
        {problem && t(problem)}
      </p>
    </div>
  );
}

export function OwnAnswer({ children }: { children: string }) {
  const t = useTranslations("activity.entry");
  return (
    <div className="rounded-cel border-2 border-ink bg-paper p-4">
      <p className="text-sm font-extrabold">{t("ownAnswer")}</p>
      <p className="mt-1 font-medium break-words whitespace-pre-line">{children}</p>
    </div>
  );
}
