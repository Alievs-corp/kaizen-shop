"use client";

import { useTranslations } from "next-intl";
import { useId, type HTMLInputAutoCompleteAttribute, type ReactNode } from "react";

import { useOwn } from "@/components/store/account-gate";
import { PanelAlert } from "@/components/store/status-panel";
import type { Address, Branch, DeliveryZone, Fulfilment } from "@/lib/api/types";
import {
  checkoutLimits,
  isAddressChosen,
  withAddress,
  withFulfilment,
  type CheckoutErrors,
  type CheckoutField,
  type CheckoutValues,
} from "@/lib/checkout";
import { comparePrices, formatPrice } from "@/lib/money";
import { branchAddress } from "@/lib/store-data";
import { cn } from "@/lib/utils";

type FieldsProps = {
  values: CheckoutValues;
  errors: CheckoutErrors;
  onChange: (values: CheckoutValues) => void;
};

type TextFieldName = keyof typeof checkoutLimits;

function TextInput({
  name,
  values,
  errors,
  onChange,
  type = "text",
  optional = false,
  autoComplete,
  hint,
}: FieldsProps & {
  name: TextFieldName;
  type?: "text" | "tel";
  optional?: boolean;
  autoComplete?: HTMLInputAutoCompleteAttribute;
  hint?: string;
}) {
  const t = useTranslations("checkout");
  const id = useId();
  const error = errors[name];
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(" ") || undefined;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-sm font-extrabold">
        {t(name)}
        {optional && <span className="font-medium text-ink-soft"> ({t("optional")})</span>}
      </label>
      <input
        id={id}
        data-field={name}
        type={type}
        className="field aria-invalid:border-danger"
        value={values[name]}
        maxLength={checkoutLimits[name]}
        autoComplete={autoComplete ?? "off"}
        required={!optional}
        onChange={(event) => onChange({ ...values, [name]: event.target.value })}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
      />
      {hint && (
        <p id={`${id}-hint`} className="text-sm font-medium text-ink-soft">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm font-bold text-danger">
          {t(error)}
        </p>
      )}
    </div>
  );
}

export function ContactFields(props: FieldsProps) {
  const t = useTranslations("checkout");
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <TextInput {...props} name="contactName" autoComplete="name" />
      <TextInput {...props} name="contactPhone" type="tel" autoComplete="tel" hint={t("contactHint")} />
    </div>
  );
}

function Choice({
  name,
  field,
  checked,
  onChoose,
  title,
  children,
}: {
  name: string;
  field: CheckoutField;
  checked: boolean;
  onChoose: () => void;
  title: string;
  children?: ReactNode;
}) {
  return (
    <label
      className={cn(
        "flex min-h-14 cursor-pointer items-center gap-3 rounded-cel border-2 border-ink px-4 py-3 has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-sakura",
        checked ? "bg-sun" : "bg-paper",
      )}
    >
      <input
        type="radio"
        name={name}
        data-field={field}
        checked={checked}
        onChange={onChoose}
        className="size-5 shrink-0 cursor-pointer accent-ink"
      />
      <span className="min-w-0">
        <span className="block font-extrabold break-words">{title}</span>
        {children}
      </span>
    </label>
  );
}

function Choices({ label, error, children }: { label: string; error?: string; children: ReactNode }) {
  const id = useId();
  return (
    <fieldset aria-describedby={error ? `${id}-error` : undefined} className="min-w-0 space-y-2">
      <legend className="mb-2 text-sm font-extrabold">{label}</legend>
      <div className="grid gap-3 sm:grid-cols-2">{children}</div>
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm font-bold text-danger">
          {error}
        </p>
      )}
    </fieldset>
  );
}

function LoadFailure({ text, onRetry }: { text: string; onRetry: () => void }) {
  const t = useTranslations("checkout");
  return (
    <div className="flex flex-wrap items-center gap-3">
      <PanelAlert>{text}</PanelAlert>
      <button type="button" onClick={onRetry} className="chip min-h-11 cursor-pointer">
        {t("retry")}
      </button>
    </div>
  );
}

function BranchChoice({ values, errors, onChange }: FieldsProps) {
  const t = useTranslations("checkout");
  const name = useId();
  const { data, loading, reload } = useOwn<Branch[]>("/branches");

  if (loading) return <p role="status">{t("loading")}</p>;
  if (!data) return <LoadFailure text={t("branchesFailed")} onRetry={reload} />;
  if (data.length === 0) return <p className="font-bold">{t("branchesEmpty")}</p>;

  return (
    <Choices label={t("branch")} error={errors.branchId && t(errors.branchId)}>
      {data.map((branch) => (
        <Choice
          key={branch.id}
          name={name}
          field="branchId"
          checked={values.branchId === branch.id}
          onChoose={() => onChange({ ...values, branchId: branch.id })}
          title={branch.name}
        >
          <span className="block text-sm font-medium">{branchAddress(branch)}</span>
          {branch.openingHours && (
            <span className="block text-sm font-medium">{branch.openingHours}</span>
          )}
        </Choice>
      ))}
    </Choices>
  );
}

type AddressesProps = { addresses: readonly Address[] };

function SavedAddresses({ values, onChange, addresses }: Pick<FieldsProps, "values" | "onChange"> & AddressesProps) {
  const t = useTranslations("checkout");
  if (addresses.length === 0) return null;
  return (
    <div role="group" aria-label={t("savedAddress")} className="space-y-2">
      <p className="text-sm font-extrabold">{t("savedAddress")}</p>
      <div className="flex flex-wrap gap-2">
        {addresses.map((address) => (
          <button
            key={address.id}
            type="button"
            aria-pressed={isAddressChosen(values, address)}
            onClick={() => onChange(withAddress(values, address))}
            className="chip min-h-11 max-w-full cursor-pointer aria-pressed:bg-sun"
          >
            <span className="truncate">{address.label ?? `${address.city}, ${address.line}`}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function ZoneFee({ zone }: { zone: DeliveryZone }) {
  const t = useTranslations("checkout");
  const paid = comparePrices(zone.fee, "0") > 0;
  return (
    <span className="block text-sm font-medium">
      <span className="block">{paid ? t("zoneFee", { fee: formatPrice(zone.fee) }) : t("zoneFree")}</span>
      {paid && zone.freeFrom && (
        <span className="block">{t("zoneFreeFrom", { amount: formatPrice(zone.freeFrom) })}</span>
      )}
    </span>
  );
}

function AddressFields({ zones, addresses, ...props }: FieldsProps & AddressesProps & { zones: DeliveryZone[] }) {
  const t = useTranslations("checkout");
  const name = useId();
  const { values, errors, onChange } = props;
  return (
    <>
      <Choices label={t("zone")} error={errors.zoneId && t(errors.zoneId)}>
        {zones.map((zone) => (
          <Choice
            key={zone.id}
            name={name}
            field="zoneId"
            checked={values.zoneId === zone.id}
            onChoose={() => onChange({ ...values, zoneId: zone.id })}
            title={zone.name}
          >
            <ZoneFee zone={zone} />
          </Choice>
        ))}
      </Choices>
      <SavedAddresses values={values} onChange={onChange} addresses={addresses} />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextInput {...props} name="city" autoComplete="address-level2" />
        <TextInput {...props} name="line" autoComplete="street-address" />
        <div className="sm:col-span-2">
          <TextInput {...props} name="note" optional />
        </div>
      </div>
    </>
  );
}

const methods: Fulfilment[] = ["PICKUP", "DELIVERY"];

export function DeliveryFields({ addresses, ...props }: FieldsProps & AddressesProps) {
  const t = useTranslations("checkout");
  const name = useId();
  const { data: zones, loading, reload } = useOwn<DeliveryZone[]>("/delivery/zones");
  const { values, onChange } = props;
  const delivers = zones !== null && zones.length > 0;

  return (
    <div className="space-y-6">
      {delivers && (
        <Choices label={t("method")}>
          {methods.map((method) => (
            <Choice
              key={method}
              name={name}
              field="fulfilment"
              checked={values.fulfilment === method}
              onChoose={() => onChange(withFulfilment(values, method, addresses))}
              title={t(method)}
            />
          ))}
        </Choices>
      )}
      {zones?.length === 0 && <p className="font-bold">{t("pickupOnly")}</p>}
      {!zones && !loading && <LoadFailure text={t("zonesFailed")} onRetry={reload} />}
      {values.fulfilment === "DELIVERY" && delivers ? (
        <AddressFields {...props} zones={zones} addresses={addresses} />
      ) : (
        <BranchChoice {...props} />
      )}
    </div>
  );
}
