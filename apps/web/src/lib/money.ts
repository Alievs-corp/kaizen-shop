export function formatAmount(value: string): string {
  const [whole = "0", fraction = "00"] = value.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const cents = fraction.padEnd(2, "0").slice(0, 2);
  return `${grouped}${cents === "00" ? "" : `.${cents}`}`;
}

export function formatPrice(value: string): string {
  return `${formatAmount(value)} ₼`;
}

export function comparePrices(first: string, second: string): number {
  const [firstWhole = "0", firstCents = ""] = first.split(".");
  const [secondWhole = "0", secondCents = ""] = second.split(".");
  const difference =
    BigInt(firstWhole + firstCents.padEnd(2, "0")) - BigInt(secondWhole + secondCents.padEnd(2, "0"));
  return difference === 0n ? 0 : difference > 0n ? 1 : -1;
}
