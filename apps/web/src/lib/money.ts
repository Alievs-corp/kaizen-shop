export function formatAmount(value: string): string {
  const [whole = "0", fraction = "00"] = value.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const cents = fraction.padEnd(2, "0").slice(0, 2);
  return `${grouped}${cents === "00" ? "" : `.${cents}`}`;
}

export function formatPrice(value: string): string {
  return `${formatAmount(value)} ₼`;
}

export function qepikOf(value: string): bigint {
  const [whole = "0", cents = ""] = value.split(".");
  return BigInt(whole + cents.padEnd(2, "0"));
}

export function sumPrices(values: readonly string[]): string {
  const digits = String(values.reduce((sum, value) => sum + qepikOf(value), 0n)).padStart(3, "0");
  return `${digits.slice(0, -2)}.${digits.slice(-2)}`;
}

export function comparePrices(first: string, second: string): number {
  const difference = qepikOf(first) - qepikOf(second);
  return difference === 0n ? 0 : difference > 0n ? 1 : -1;
}
