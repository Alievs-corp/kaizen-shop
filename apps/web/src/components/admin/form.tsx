"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Danger } from "iconsax-reactjs";
import { useId, type ComponentProps, type ReactNode } from "react";
import {
  Controller,
  useForm,
  type Control,
  type ControllerRenderProps,
  type FieldPath,
  type FieldValues,
  type UseFormProps,
} from "react-hook-form";
import type { z } from "zod";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

export function useZodForm<Input extends FieldValues, Output extends FieldValues>(
  schema: z.ZodType<Output, Input>,
  options: Omit<UseFormProps<Input, unknown, Output>, "resolver"> = {},
) {
  return useForm<Input, unknown, Output>({ mode: "onTouched", ...options, resolver: zodResolver(schema) });
}

type ControlProps<Values extends FieldValues, Name extends FieldPath<Values>> = {
  field: ControllerRenderProps<Values, Name>;
  id: string;
  invalid: boolean;
  describedBy: string | undefined;
};

export function FormField<Values extends FieldValues, Name extends FieldPath<Values>>({
  control,
  name,
  label,
  hint,
  required,
  className,
  render,
}: {
  control: Control<Values, unknown, FieldValues>;
  name: Name;
  label: ReactNode;
  hint?: ReactNode;
  required?: boolean;
  className?: string;
  render: (props: ControlProps<Values, Name>) => ReactNode;
}) {
  const id = useId();
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const invalid = fieldState.invalid;
        const describedBy =
          [hint ? `${id}-hint` : null, invalid ? `${id}-error` : null].filter(Boolean).join(" ") || undefined;
        return (
          <div data-invalid={invalid} className={cn("flex min-w-0 flex-col gap-1.5", className)}>
            <Label htmlFor={id}>
              {label}
              {required ? (
                <span aria-hidden="true" className="text-destructive">
                  *
                </span>
              ) : null}
            </Label>
            {render({ field, id, invalid, describedBy })}
            {hint ? (
              <p id={`${id}-hint`} className="text-xs text-muted-foreground">
                {hint}
              </p>
            ) : null}
            {invalid ? (
              <p id={`${id}-error`} role="alert" className="text-xs font-bold text-destructive">
                {fieldState.error?.message}
              </p>
            ) : null}
          </div>
        );
      }}
    />
  );
}

export function TextField<Values extends FieldValues, Name extends FieldPath<Values>>({
  control,
  name,
  label,
  hint,
  required,
  className,
  ...input
}: Omit<ComponentProps<typeof Input>, "name" | "required"> & {
  control: Control<Values, unknown, FieldValues>;
  name: Name;
  label: ReactNode;
  hint?: ReactNode;
  required?: boolean;
}) {
  return (
    <FormField
      control={control}
      name={name}
      label={label}
      hint={hint}
      required={required}
      className={className}
      render={({ field, id, invalid, describedBy }) => (
        <Input {...input} {...field} id={id} aria-invalid={invalid} aria-describedby={describedBy} />
      )}
    />
  );
}

export function FormAlert({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <p role="alert" className="flex items-start gap-2 rounded-md border border-destructive bg-card px-3 py-2 text-destructive">
      <Danger className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <span className="min-w-0 break-words">{message}</span>
    </p>
  );
}

export function FormSection({ title, children }: { title: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-card p-4 md:p-5">
      <h2 className="mb-4 text-base font-bold">{title}</h2>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}
