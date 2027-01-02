"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDebounced } from "@/hooks/use-debounced";
import type { CustomerRow } from "@/lib/admin/accounts";
import { useGetCustomersQuery } from "@/lib/admin/api/customers";
import { describeError } from "@/lib/admin/api/errors";
import { contactOf } from "@/lib/admin/format";

export function CustomerPicker({
  id,
  invalid,
  describedBy,
  onPick,
}: {
  id?: string;
  invalid?: boolean;
  describedBy?: string;
  onPick: (customer: CustomerRow) => void;
}) {
  const [text, setText] = useState("");
  const query = useDebounced(text.trim(), 300);
  const { currentData, error, isFetching } = useGetCustomersQuery(
    { q: query, status: "", sort: null, page: 0, size: 8 },
    { skip: !query },
  );

  return (
    <div className="flex flex-col gap-2">
      <Input
        id={id}
        type="search"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
        placeholder="Ad, e-poçt və ya telefon üzrə axtar"
        aria-label={id ? undefined : "Müştəri axtar"}
        aria-invalid={invalid}
        aria-describedby={describedBy}
      />
      {query && currentData ? (
        <ul className="divide-border border-border flex flex-col divide-y rounded-md border">
          {currentData.content.map((customer) => (
            <li key={customer.id} className="flex items-center justify-between gap-3 px-3 py-1.5">
              <span className="min-w-0 break-words">
                {customer.name || "Ad yazılmayıb"}{" "}
                <span className="text-muted-foreground whitespace-nowrap tabular-nums">{contactOf(customer)}</span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Seç: ${customer.name || contactOf(customer)}`}
                onClick={() => onPick(customer)}
              >
                Seç
              </Button>
            </li>
          ))}
          {currentData.content.length === 0 ? (
            <li className="text-muted-foreground px-3 py-2">Belə müştəri tapılmadı.</li>
          ) : null}
        </ul>
      ) : null}
      <p role="status" className="text-xs font-bold empty:hidden">
        {error ? describeError(error) : isFetching ? "Axtarılır" : null}
      </p>
    </div>
  );
}
