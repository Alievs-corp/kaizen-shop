"use client";

import { useState } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { FormAlert, FormField, useZodForm } from "@/components/admin/form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCountdown } from "@/hooks/use-countdown";
import { canEnterPanel, landingPath, loginErrorMessage, roleLabels } from "@/lib/admin/auth";
import { callSession } from "@/lib/admin/session-client";
import type { CodeRequest, User } from "@/lib/api/types";
import { normalizePhone } from "@/lib/phone";

const phoneSchema = z.object({
  phone: z.string().refine((value) => normalizePhone(value) !== null, "Nömrəni +994 50 123 45 67 formatında yazın"),
});

const codeSchema = z.object({
  code: z.string().trim().regex(/^\d{4,8}$/, "SMS kodu 4–8 rəqəmdən ibarət olmalıdır"),
});

function requestCode(phone: string) {
  return callSession<CodeRequest>("/api/session/otp", "POST", { phone });
}

function PhoneStep({
  initialPhone,
  notice,
  onSent,
}: {
  initialPhone: string;
  notice: string | null;
  onSent: (phone: string, resendAfter: number) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const form = useZodForm(phoneSchema, { defaultValues: { phone: initialPhone } });

  const onSubmit = form.handleSubmit(async (values) => {
    const phone = normalizePhone(values.phone);
    if (!phone) return;
    setError(null);
    const result = await requestCode(phone);
    if (result.ok) onSent(phone, result.data?.resendAfterSeconds ?? 0);
    else setError(loginErrorMessage("phone", result.status));
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormAlert message={error ?? notice} />
      <FormField
        control={form.control}
        name="phone"
        label="Telefon nömrəsi"
        hint="Nömrəyə birdəfəlik SMS kodu göndəriləcək."
        render={({ field, id, invalid, describedBy }) => (
          <Input
            {...field}
            id={id}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="+994 50 123 45 67"
            aria-invalid={invalid}
            aria-describedby={describedBy}
          />
        )}
      />
      <Button type="submit" size="lg" disabled={form.formState.isSubmitting}>
        {form.formState.isSubmitting ? "Göndərilir" : "Kod göndər"}
      </Button>
    </form>
  );
}

function CodeStep({
  phone,
  next,
  resendIn,
  onResent,
  onBack,
  onRejected,
}: {
  phone: string;
  next: string;
  resendIn: number;
  onResent: (resendAfter: number) => void;
  onBack: () => void;
  onRejected: (notice: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [entering, setEntering] = useState(false);
  const [resending, setResending] = useState(false);
  const form = useZodForm(codeSchema, { defaultValues: { code: "" } });
  const busy = form.formState.isSubmitting || entering;

  const onSubmit = form.handleSubmit(async ({ code }) => {
    setError(null);
    const result = await callSession<User>("/api/session/verify", "POST", { phone, code });
    if (!result.ok || !result.data) {
      setError(loginErrorMessage("code", result.status));
      return;
    }
    if (!canEnterPanel(result.data.role)) {
      await callSession<null>("/api/session", "DELETE");
      onRejected(
        `Bu hesabın admin panelinə icazəsi yoxdur. Hesabın rolu: ${roleLabels[result.data.role]}. Giriş yalnız əməkdaş, administrator və satıcı hesabları üçündür.`,
      );
      return;
    }
    setEntering(true);
    window.location.assign(landingPath(result.data.role, next));
  });

  async function resend() {
    setResending(true);
    setError(null);
    const result = await requestCode(phone);
    setResending(false);
    if (!result.ok) {
      setError(loginErrorMessage("phone", result.status));
      return;
    }
    onResent(result.data?.resendAfterSeconds ?? 0);
    toast.success("Kod yenidən göndərildi.");
  }

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <p className="text-muted-foreground">
        Kod <span className="font-bold whitespace-nowrap text-foreground">{phone}</span> nömrəsinə göndərildi.
      </p>
      <FormAlert message={error} />
      <FormField
        control={form.control}
        name="code"
        label="SMS kodu"
        render={({ field, id, invalid, describedBy }) => (
          <Input
            {...field}
            id={id}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={8}
            autoFocus
            className="h-11 text-center text-lg font-bold tracking-[0.3em]"
            aria-invalid={invalid}
            aria-describedby={describedBy}
          />
        )}
      />
      <Button type="submit" size="lg" disabled={busy}>
        {busy ? "Yoxlanılır" : "Daxil ol"}
      </Button>
      <div className="flex flex-wrap justify-between gap-2">
        <Button variant="link" className="px-0" disabled={busy} onClick={onBack}>
          Nömrəni dəyiş
        </Button>
        <Button variant="link" className="px-0" disabled={busy || resending || resendIn > 0} onClick={resend}>
          {resendIn > 0 ? `Yenidən göndər: ${resendIn} san` : "Kodu yenidən göndər"}
        </Button>
      </div>
    </form>
  );
}

export function LoginForm({ next, signedInPhone }: { next: string; signedInPhone: string | null }) {
  const [phone, setPhone] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const { left: resendIn, start: startCountdown } = useCountdown();
  const [notice, setNotice] = useState<string | null>(
    signedInPhone
      ? `Hazırda ${signedInPhone} nömrəli hesabla daxil olmusunuz. Bu hesabın admin panelinə icazəsi yoxdur. Əməkdaş və ya satıcı nömrəsi ilə daxil olun.`
      : null,
  );

  if (codeSent) {
    return (
      <CodeStep
        phone={phone}
        next={next}
        resendIn={resendIn}
        onResent={startCountdown}
        onBack={() => setCodeSent(false)}
        onRejected={(message) => {
          setNotice(message);
          setCodeSent(false);
        }}
      />
    );
  }

  return (
    <PhoneStep
      initialPhone={phone}
      notice={notice}
      onSent={(sent, resendAfter) => {
        startCountdown(resendAfter);
        setPhone(sent);
        setNotice(null);
        setCodeSent(true);
      }}
    />
  );
}
