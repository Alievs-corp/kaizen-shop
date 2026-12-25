export type CsvValue = string | number | boolean | null | undefined;

export const csvSeparator = ";";

const byteOrderMark = String.fromCharCode(0xfeff);

const formulaStart = /^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/u;

export function csvCell(value: CsvValue): string {
  if (value === null || value === undefined) return '""';
  const raw = String(value);
  const safe = typeof value === "string" && formulaStart.test(raw) ? `'${raw}` : raw;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function toCsv(rows: CsvValue[][]): string {
  return byteOrderMark + rows.map((row) => row.map(csvCell).join(csvSeparator)).join("\r\n");
}
