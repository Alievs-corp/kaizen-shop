import { z } from "zod";

import type { LocalizedText } from "./types";
import { amountField } from "./amounts";
import type { CsvValue } from "./csv";
import { localizedField, localizedValues, sortOrderField } from "./fields";

export type AdminDeliveryZone = {
  id: string;
  name: LocalizedText;
  fee: string;
  freeFrom: string | null;
  sortOrder: number;
  active: boolean;
  updatedAt: string;
};

export const deliveryZoneSchema = z.object({
  name: localizedField(120, "Azərbaycan dilində ad yazın"),
  fee: amountField("999999.99"),
  freeFrom: amountField("99999999.99", { optional: true }),
  sortOrder: sortOrderField,
  active: z.boolean(),
});

export type DeliveryZoneValues = z.infer<typeof deliveryZoneSchema>;

export function deliveryZoneValues(zone: AdminDeliveryZone | null, nextSortOrder: number): DeliveryZoneValues {
  return {
    name: localizedValues(zone?.name),
    fee: zone?.fee ?? "",
    freeFrom: zone?.freeFrom ?? "",
    sortOrder: String(zone?.sortOrder ?? nextSortOrder),
    active: zone?.active ?? true,
  };
}

export function deliveryZonePayload(values: DeliveryZoneValues) {
  return {
    ...values,
    freeFrom: values.freeFrom || null,
    sortOrder: Number.parseInt(values.sortOrder, 10),
  };
}

export type DeliveryZonePayload = ReturnType<typeof deliveryZonePayload>;

export function deliveryZoneCsv(rows: readonly AdminDeliveryZone[]): CsvValue[][] {
  return [
    ["Ad (az)", "Ad (ru)", "Ad (en)", "Qiymət (AZN)", "Pulsuz həddi (AZN)", "Sıra", "Status"],
    ...rows.map((row) => [
      row.name.az,
      row.name.ru,
      row.name.en,
      row.fee,
      row.freeFrom,
      row.sortOrder,
      row.active ? "Aktiv" : "Gizli",
    ]),
  ];
}
