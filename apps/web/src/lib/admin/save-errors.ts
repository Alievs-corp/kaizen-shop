import type { FieldPath, FieldValues, UseFormSetError } from "react-hook-form";

import { describeError, isAdminApiError } from "./api/errors";
import { fieldPath, translateServerMessage } from "./fields";

export function describeRefusal(error: unknown): string {
  if (!isAdminApiError(error) || (error.status !== 409 && error.status !== 400)) return describeError(error);
  const [reason = error.message] = Object.values(error.fields);
  return translateServerMessage(reason);
}

export type SaveConflict = "written" | "retry" | null;

export function saveConflict(error: unknown, writtenMessage: string): SaveConflict {
  if (!isAdminApiError(error) || error.status !== 409) return null;
  return error.message === writtenMessage ? "written" : "retry";
}

export const conflictText = "Yadda saxlanılmadı. Yenidən cəhd edin.";

export function showSaveError<Values extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<Values>,
  isField: (path: string) => boolean,
): string {
  if (!isAdminApiError(error)) return describeError(error);
  if (error.status === 409 && /\bslug\b/i.test(error.message)) {
    if (isField("slug")) {
      setError("slug" as FieldPath<Values>, { type: "server", message: "Bu slug artıq istifadə olunur" });
      return "Bu slug artıq istifadə olunur.";
    }
  }
  const entries = Object.entries(error.fields);
  if (entries.length === 0) {
    const translated = translateServerMessage(error.message);
    return error.status === 409 && translated !== error.message ? translated : describeError(error);
  }
  const unmapped: string[] = [];
  for (const [key, message] of entries) {
    const path = fieldPath(key);
    const text = translateServerMessage(message);
    if (isField(path)) setError(path as FieldPath<Values>, { type: "server", message: text });
    else unmapped.push(`${key}: ${text}`);
  }
  return ["Server bəzi sahələri qəbul etmədi.", ...unmapped].join(" ");
}
