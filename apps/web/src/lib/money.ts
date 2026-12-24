export function formatPrice(value: string): string {
  const [whole = "0", fraction = "00"] = value.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const cents = fraction.padEnd(2, "0").slice(0, 2);
  return `${grouped}${cents === "00" ? "" : `.${cents}`} ₼`;
}
