"use client";

import { Mobile, Monitor } from "iconsax-reactjs";
import { useLocale, useTranslations } from "next-intl";
import { useId, useState, type FormEvent } from "react";

import { AccountGate, useOwn } from "@/components/store/account-gate";
import { syncFavourites } from "@/components/store/favourites-store";
import { endSession, signOut, updateUser } from "@/components/store/session-store";
import { PanelAlert, PanelSkeleton, StatusPanel } from "@/components/store/status-panel";
import { useRouter } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { describeDevice, isMobileDevice } from "@/lib/account";
import type { AccountSession, User } from "@/lib/api/types";
import { request, statusOf } from "@/lib/backend";
import { formatDateTime } from "@/lib/dates";
import { normalizePhone } from "@/lib/phone";
import { cn } from "@/lib/utils";

const maxName = 120;

function ProfileForm({ user }: { user: User }) {
  const t = useTranslations("account");
  const locale = useLocale();
  const id = useId();
  const [name, setName] = useState(user.name ?? "");
  const [phone, setPhone] = useState(user.phone ?? "");
  const [phoneWrong, setPhoneWrong] = useState(false);
  const phoneLocked = user.email === null;
  const [language, setLanguage] = useState(user.locale);
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<"saved" | "failed" | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setOutcome(null);
    const number = phone.trim() ? normalizePhone(phone) : "";
    setPhoneWrong(number === null);
    if (number === null) {
      document.getElementById(`${id}-phone`)?.focus();
      return;
    }
    setBusy(true);
    try {
      const body = { name: name.trim(), locale: language, ...(phoneLocked ? {} : { phone: number }) };
      const saved = await request<User>("/api/backend/me", { method: "PATCH", body, locale });
      setName(saved.name ?? "");
      setPhone(saved.phone ?? "");
      updateUser(saved);
      setOutcome("saved");
    } catch (error) {
      if (statusOf(error) === 401) endSession();
      else setOutcome("failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <StatusPanel title={t("pages.profile")} tone="bg-paper">
      <form onSubmit={submit} noValidate className="space-y-5">
        <div className="space-y-1.5">
          <label htmlFor={`${id}-name`} className="block text-sm font-extrabold">
            {t("name")}
          </label>
          <input
            id={`${id}-name`}
            className="field"
            value={name}
            maxLength={maxName}
            autoComplete="name"
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <label htmlFor={`${id}-phone`} className="block text-sm font-extrabold">
            {t("phone")}
          </label>
          <input
            id={`${id}-phone`}
            className={cn("field aria-invalid:border-danger", phoneLocked && "bg-mist")}
            type="tel"
            value={phone}
            maxLength={30}
            autoComplete="tel"
            placeholder="+994 50 123 45 67"
            readOnly={phoneLocked}
            onChange={(event) => setPhone(event.target.value)}
            aria-invalid={phoneWrong}
            aria-describedby={`${id}-phone-hint ${id}-phone-error`}
          />
          <p id={`${id}-phone-hint`} className="text-sm font-medium text-ink-soft">
            {t(phoneLocked ? "loginPhoneHint" : "phoneHint")}
          </p>
          <p id={`${id}-phone-error`} aria-live="polite" className="text-sm font-bold text-danger">
            {phoneWrong && t("phoneInvalid")}
          </p>
        </div>
        {user.email && (
          <div className="space-y-1.5">
            <label htmlFor={`${id}-email`} className="block text-sm font-extrabold">
              {t("email")}
            </label>
            <input
              id={`${id}-email`}
              className="field bg-mist"
              value={user.email}
              readOnly
              aria-describedby={`${id}-email-hint`}
            />
            <p id={`${id}-email-hint`} className="text-sm font-medium text-ink-soft">
              {t("emailHint")}
            </p>
          </div>
        )}
        <fieldset className="space-y-2">
          <legend className="text-sm font-extrabold">{t("smsLanguage")}</legend>
          <div className="flex flex-wrap gap-x-6">
            {routing.locales.map((option) => (
              <label key={option} className="flex min-h-11 cursor-pointer items-center gap-2 font-bold">
                <input
                  type="radio"
                  name={`${id}-language`}
                  value={option}
                  checked={language === option}
                  onChange={() => setLanguage(option)}
                  className="size-5 cursor-pointer accent-cobalt"
                />
                {t(`languages.${option}`)}
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" disabled={busy} className="btn btn-sun">
          {busy ? t("wait") : t("save")}
        </button>
        <p role="status" className="min-h-6 font-bold">
          {outcome === "saved" && t("saved")}
          {outcome === "failed" && <span className="text-danger">{t("failed")}</span>}
        </p>
      </form>
    </StatusPanel>
  );
}

function Devices() {
  const t = useTranslations("account");
  const locale = useLocale();
  const router = useRouter();
  const { data, loading, reload } = useOwn<AccountSession[]>("/me/sessions");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  async function run(task: () => Promise<unknown>) {
    setBusy(true);
    setFailed(false);
    try {
      await task();
    } catch (error) {
      if (statusOf(error) === 401) endSession();
      else setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  function close(id: string) {
    void run(async () => {
      await request<null>(`/api/backend/me/sessions/${id}`, { method: "DELETE", locale });
      reload();
    });
  }

  function closeAll() {
    void run(async () => {
      await request<null>("/api/backend/me/sessions", { method: "DELETE", locale });
      await signOut();
      void syncFavourites();
      router.refresh();
    });
  }

  if (loading) return <PanelSkeleton label={t("loading")} />;

  return (
    <StatusPanel title={t("devices")} tone="bg-paper">
      <p className="font-medium">{t("devicesText")}</p>
      {data ? (
        <>
          <ul className="space-y-3">
            {data.map((session) => {
              const DeviceIcon = isMobileDevice(session.userAgent) ? Mobile : Monitor;
              const device = describeDevice(session.userAgent) ?? t("unknownDevice");
              return (
                <li key={session.id} className="flex flex-wrap items-center gap-3 rounded-cel border-2 border-ink p-4">
                  <DeviceIcon size={24} className="shrink-0" />
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="font-extrabold">{device}</p>
                    <p className="text-sm font-medium text-ink-soft">
                      {t("lastUsed", { date: formatDateTime(session.lastUsedAt) })}
                    </p>
                  </div>
                  {session.current ? (
                    <span className="rounded-full border-2 border-ink bg-mint px-3 py-0.5 text-xs font-extrabold">
                      {t("thisDevice")}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => close(session.id)}
                      disabled={busy}
                      aria-label={t("closeDeviceNamed", { device })}
                      className="chip min-h-11 cursor-pointer"
                    >
                      {t("signOut")}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <button type="button" onClick={closeAll} disabled={busy} className="btn btn-paper whitespace-normal">
            {t("signOutEverywhere")}
          </button>
        </>
      ) : (
        <button type="button" onClick={reload} className="btn btn-sun">
          {t("retry")}
        </button>
      )}
      {failed && <PanelAlert>{t("failed")}</PanelAlert>}
    </StatusPanel>
  );
}

export function AccountProfile() {
  return (
    <AccountGate>
      {(user) => (
        <div className="grid gap-8 lg:grid-cols-2 lg:items-start">
          <ProfileForm user={user} />
          <Devices />
        </div>
      )}
    </AccountGate>
  );
}
