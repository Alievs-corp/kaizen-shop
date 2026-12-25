import { z } from "zod";

import type { CsvValue } from "./csv";
import { localizedField, localizedValues, sortOrderField, textField } from "./fields";
import type { LocalizedInput, LocalizedText } from "./types";

export type AdminFaqEntry = {
  id: string;
  question: LocalizedText;
  answer: LocalizedText;
  keywords: string;
  sortOrder: number;
  active: boolean;
  updatedAt: string;
};

export type FaqPayload = {
  question: LocalizedInput;
  answer: LocalizedInput;
  keywords: string;
  sortOrder: number;
  active: boolean;
};

export const faqFormSchema = z.object({
  question: localizedField(300, "Azərbaycan dilində sualı yazın"),
  answer: localizedField(2000, "Azərbaycan dilində cavabı yazın"),
  keywords: textField(500),
  sortOrder: sortOrderField,
  active: z.boolean(),
});

export type FaqFormValues = z.infer<typeof faqFormSchema>;

const formFields = new Set([
  ...["question", "answer"].flatMap((field) => ["az", "ru", "en"].map((locale) => `${field}.${locale}`)),
  "keywords",
  "sortOrder",
  "active",
]);

export function isFaqField(path: string): boolean {
  return formFields.has(path);
}

export function faqValues(entry: AdminFaqEntry | null, nextSortOrder: number): FaqFormValues {
  return {
    question: localizedValues(entry?.question),
    answer: localizedValues(entry?.answer),
    keywords: entry?.keywords ?? "",
    sortOrder: String(entry?.sortOrder ?? nextSortOrder),
    active: entry?.active ?? true,
  };
}

export function faqPayload(values: FaqFormValues): FaqPayload {
  return { ...values, sortOrder: Number.parseInt(values.sortOrder, 10) };
}

export function faqCsv(rows: readonly AdminFaqEntry[]): CsvValue[][] {
  return [
    ["Sual (az)", "Sual (ru)", "Sual (en)", "Cavab (az)", "Cavab (ru)", "Cavab (en)", "Açar sözlər", "Sıra", "Status"],
    ...rows.map((row) => [
      row.question.az,
      row.question.ru,
      row.question.en,
      row.answer.az,
      row.answer.ru,
      row.answer.en,
      row.keywords,
      row.sortOrder,
      row.active ? "Aktiv" : "Gizli",
    ]),
  ];
}
