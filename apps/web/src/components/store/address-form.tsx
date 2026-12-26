"use client";

import { useLocale, useTranslations } from "next-intl";
import { useId, useState, type FormEvent, type HTMLInputAutoCompleteAttribute } from "react";

import { endSession } from "@/components/store/session-store";
import { PanelAlert, StatusPanel } from "@/components/store/status-panel";
import {
  addressLimits,
  addressValues,
  checkAddress,
  type AddressErrors,
  type AddressField,
  type AddressValues,
} from "@/lib/account";
import type { Address } from "@/lib/api/types";
import { request, statusOf } from "@/lib/backend";

const fields: { name: AddressField; optional?: true; autoComplete?: HTMLInputAutoCompleteAttribute; wide?: true }[] = [
  { name: "recipientName", autoComplete: "name" },
  { name: "phone", autoComplete: "tel" },
  { name: "city", autoComplete: "address-level2" },
  { name: "label", optional: true },
  { name: "line", autoComplete: "street-address", wide: true },
  { name: "note", optional: true, wide: true },
];

export function AddressForm({
  address,
  onSaved,
  onCancel,
}: {
  address: Address | null;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const t = useTranslations("account");
  const locale = useLocale();
  const id = useId();
  const [values, setValues] = useState<AddressValues>(() => addressValues(address));
  const [errors, setErrors] = useState<AddressErrors>({});
  const [problem, setProblem] = useState<"failed" | "addressesFull" | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const checked = checkAddress(values);
    setErrors(checked.errors);
    setProblem(null);
    const wrong = fields.find(({ name }) => checked.errors[name]);
    if (wrong) {
      document.getElementById(`${id}-${wrong.name}`)?.focus();
      return;
    }
    setBusy(true);
    try {
      await request<Address>(`/api/backend/me/addresses${address ? `/${address.id}` : ""}`, {
        method: address ? "PUT" : "POST",
        body: checked.body,
        locale,
      });
      onSaved();
    } catch (error) {
      const status = statusOf(error);
      if (status === 401) endSession();
      else setProblem(status === 409 ? "addressesFull" : "failed");
      setBusy(false);
    }
  }

  return (
    <StatusPanel title={t(address ? "editAddress" : "newAddress")} tone="bg-paper">
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {fields.map(({ name, optional, autoComplete, wide }, index) => (
            <div key={name} className={wide ? "space-y-1.5 sm:col-span-2" : "space-y-1.5"}>
              <label htmlFor={`${id}-${name}`} className="block text-sm font-extrabold">
                {t(`address.${name}`)}
                {optional && <span className="font-medium text-ink-soft"> ({t("optional")})</span>}
              </label>
              <input
                id={`${id}-${name}`}
                className="field aria-invalid:border-danger"
                type={name === "phone" ? "tel" : "text"}
                value={values[name]}
                maxLength={addressLimits[name]}
                autoComplete={autoComplete ?? "off"}
                placeholder={name === "phone" ? "+994 50 123 45 67" : undefined}
                autoFocus={index === 0}
                required={!optional}
                onChange={(event) => setValues({ ...values, [name]: event.target.value })}
                aria-invalid={Boolean(errors[name])}
                aria-describedby={errors[name] ? `${id}-${name}-error` : undefined}
              />
              {errors[name] && (
                <p id={`${id}-${name}-error`} role="alert" className="text-sm font-bold text-danger">
                  {t(errors[name])}
                </p>
              )}
            </div>
          ))}
        </div>
        {address?.isDefault ? null : (
          <label className="flex min-h-11 cursor-pointer items-center gap-3 font-bold">
            <input
              type="checkbox"
              checked={values.isDefault}
              onChange={(event) => setValues({ ...values, isDefault: event.target.checked })}
              className="size-6 shrink-0 cursor-pointer accent-cobalt"
            />
            {t("makeDefault")}
          </label>
        )}
        {problem && <PanelAlert>{t(problem)}</PanelAlert>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={busy} className="btn btn-sun">
            {busy ? t("wait") : t("save")}
          </button>
          <button type="button" onClick={onCancel} disabled={busy} className="btn btn-paper">
            {t("cancel")}
          </button>
        </div>
      </form>
    </StatusPanel>
  );
}
