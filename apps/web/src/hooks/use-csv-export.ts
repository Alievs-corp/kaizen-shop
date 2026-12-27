import { useState } from "react";
import { toast } from "sonner";

import { describeError } from "@/lib/admin/api/errors";
import { toCsv, type CsvValue } from "@/lib/admin/csv";
import { downloadCsv } from "@/lib/admin/download";
import { dateStamp } from "@/lib/admin/format";
import { collectPages } from "@/lib/admin/products";
import type { Page } from "@/lib/api/types";

const exportPageSize = 100;

export function useCsvExport<Row>(
  name: string,
  loadPage: (page: number, size: number) => Promise<Page<Row>>,
  toRows: (rows: Row[]) => CsvValue[][],
  describe: (error: unknown) => string = describeError,
) {
  const [exporting, setExporting] = useState(false);

  async function exportCsv() {
    setExporting(true);
    try {
      const rows = await collectPages((page) => loadPage(page, exportPageSize));
      downloadCsv(`${name}-${dateStamp()}.csv`, toCsv(toRows(rows)));
    } catch (failure) {
      toast.error(describe(failure));
    } finally {
      setExporting(false);
    }
  }

  return { exporting, exportCsv };
}
