"use client";

import { Send2 } from "iconsax-reactjs";
import { useId, type SubmitEvent } from "react";

export function MessageForm({
  label,
  action,
  pendingLabel,
  value,
  onChange,
  onSend,
  pending,
  maxLength,
  error,
  multiline = false,
}: {
  label: string;
  action: string;
  pendingLabel: string;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  pending: boolean;
  maxLength: number;
  error: string | null;
  multiline?: boolean;
}) {
  const id = useId();
  const shared = {
    id,
    value,
    maxLength,
    required: true,
    readOnly: pending,
    "aria-invalid": Boolean(error),
    "aria-describedby": error ? `${id}-error` : undefined,
  };

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!pending && value.trim()) onSend();
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <label htmlFor={id} className="block font-extrabold">
        {label}
      </label>
      {multiline ? (
        <textarea
          {...shared}
          rows={4}
          onChange={(event) => onChange(event.target.value)}
          className="field block rounded-cel py-3"
        />
      ) : (
        <input {...shared} onChange={(event) => onChange(event.target.value)} className="field" autoComplete="off" />
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="font-bold text-danger">
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-sun" disabled={pending || !value.trim()}>
        <Send2 size={20} />
        {pending ? pendingLabel : action}
      </button>
    </form>
  );
}
