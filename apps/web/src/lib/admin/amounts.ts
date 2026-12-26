import { z } from "zod";

import { toQepik } from "./product-form";

type AmountOptions = { positive?: boolean; optional?: boolean };

export function amountField(max: string, { positive = false, optional = false }: AmountOptions = {}) {
  const highest = toQepik(max) ?? BigInt(0);
  const lowest = BigInt(positive ? 1 : 0);
  return z
    .string()
    .trim()
    .refine(
      (value) => {
        if (value === "") return optional;
        const amount = toQepik(value);
        return amount !== null && amount >= lowest && amount <= highest;
      },
      `${positive ? "0.01" : "0"} ilə ${max} arasında yazın, məsələn 5 və ya 5.50${optional ? ". Boş da qala bilər" : ""}`,
    );
}
