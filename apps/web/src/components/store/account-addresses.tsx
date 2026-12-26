"use client";

import { Add, Edit2, Trash } from "iconsax-reactjs";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";

import { AccountGate, useOwn } from "@/components/store/account-gate";
import { AddressForm } from "@/components/store/address-form";
import { endSession } from "@/components/store/session-store";
import { PanelAlert, PanelSkeleton } from "@/components/store/status-panel";
import { maxAddresses } from "@/lib/account";
import type { Address } from "@/lib/api/types";
import { request, statusOf } from "@/lib/backend";

function AddressCard({
  address,
  onEdit,
  onRemoved,
}: {
  address: Address;
  onEdit: () => void;
  onRemoved: () => void;
}) {
  const t = useTranslations("account");
  const locale = useLocale();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const title = address.label ?? address.city;

  async function remove() {
    setBusy(true);
    setFailed(false);
    try {
      await request<null>(`/api/backend/me/addresses/${address.id}`, { method: "DELETE", locale });
      onRemoved();
    } catch (error) {
      if (statusOf(error) === 401) endSession();
      else setFailed(true);
      setBusy(false);
    }
  }

  return (
    <li className="flex flex-col gap-3 rounded-cel border-2 border-ink bg-paper p-5">
      <div className="flex items-start justify-between gap-3">
        <h2 className="min-w-0 text-xl font-extrabold break-words">{title}</h2>
        {address.isDefault && (
          <span className="shrink-0 rounded-full border-2 border-ink bg-mint px-3 py-0.5 text-xs font-extrabold">
            {t("default")}
          </span>
        )}
      </div>
      <address className="font-medium break-words not-italic">
        <span className="block">{address.recipientName}</span>
        <span className="block">{address.phone}</span>
        <span className="block">{`${address.city}, ${address.line}`}</span>
        {address.note && <span className="block text-ink-soft">{address.note}</span>}
      </address>
      {failed && <PanelAlert>{t("failed")}</PanelAlert>}
      {asking ? (
        <div
          key="question"
          role="group"
          aria-label={t("removeQuestion")}
          className="mt-auto flex flex-wrap items-center gap-2"
        >
          <p className="w-full font-extrabold">{t("removeQuestion")}</p>
          <button type="button" onClick={remove} disabled={busy} className="chip min-h-11 cursor-pointer bg-sakura">
            {busy ? t("wait") : t("remove")}
          </button>
          <button type="button" onClick={() => setAsking(false)} disabled={busy} autoFocus className="chip min-h-11 cursor-pointer">
            {t("cancel")}
          </button>
        </div>
      ) : (
        <div key="actions" className="mt-auto flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onEdit}
            aria-label={t("editNamed", { name: title })}
            className="chip min-h-11 cursor-pointer"
          >
            <Edit2 size={18} />
            {t("edit")}
          </button>
          <button
            type="button"
            onClick={() => setAsking(true)}
            aria-label={t("removeNamed", { name: title })}
            className="chip min-h-11 cursor-pointer"
          >
            <Trash size={18} />
            {t("remove")}
          </button>
        </div>
      )}
    </li>
  );
}

function AddressBook() {
  const t = useTranslations("account");
  const { data, failure, loading, reload } = useOwn<Address[]>("/me/addresses");
  const [removed, setRemoved] = useState<string[]>([]);
  const [editing, setEditing] = useState<Address | "new" | null>(null);

  if (loading) return <PanelSkeleton label={t("loading")} />;

  if (!data) {
    return (
      <div role="alert" className="flex flex-col items-center gap-4 py-12 text-center">
        <p className="font-extrabold">{t("loadFailed")}</p>
        <button type="button" onClick={reload} className="btn btn-sun">
          {t("retry")}
        </button>
      </div>
    );
  }

  if (editing) {
    return (
      <div className="max-w-3xl">
        <AddressForm
          address={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      </div>
    );
  }

  const add = (
    <button type="button" onClick={() => setEditing("new")} className="btn btn-sun">
      <Add size={22} />
      {t("addAddress")}
    </button>
  );

  const addresses = data.filter((address) => !removed.includes(address.id));
  const stale = failure !== null && (
    <div className="flex flex-wrap items-center gap-3">
      <PanelAlert>{t("loadFailed")}</PanelAlert>
      <button type="button" onClick={reload} className="chip min-h-11 cursor-pointer">
        {t("retry")}
      </button>
    </div>
  );

  if (addresses.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-8 text-center">
        <Image src="/brand/mascot.webp" alt="" width={150} height={304} />
        <p className="max-w-md text-lg font-extrabold text-balance">{t("addressesEmpty")}</p>
        {stale}
        {add}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {stale}
      <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {addresses.map((address) => (
          <AddressCard
            key={address.id}
            address={address}
            onEdit={() => setEditing(address)}
            onRemoved={() => {
              setRemoved((ids) => [...ids, address.id]);
              reload();
            }}
          />
        ))}
      </ul>
      {addresses.length < maxAddresses ? add : <p className="font-bold">{t("addressesFull")}</p>}
    </div>
  );
}

export function AccountAddresses() {
  return <AccountGate>{() => <AddressBook />}</AccountGate>;
}
