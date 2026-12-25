export function normalizePhone(value: string): string | null {
  const compact = value.replace(/[\s()-]/g, "");
  const international = compact.startsWith("+");
  const digits = international ? compact.slice(1) : compact;
  if (!/^\d+$/.test(digits)) return null;
  if (international) return digits.length >= 9 && digits.length <= 15 ? `+${digits}` : null;
  if (digits.startsWith("994") && digits.length === 12) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+994${digits.slice(1)}`;
  return digits.length === 9 ? `+994${digits}` : null;
}
