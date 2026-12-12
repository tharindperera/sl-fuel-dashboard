import type {
  AnnualAggregatedData,
  ArchiveMetaData,
  ArchiveRow,
  ChartSeriesPoint,
  CurrentRatesData,
  MonthlyAggregatedData,
  PipelineStatusData,
  TrendsKpisData,
} from "../types/fuel";
import type { LankaIocPricesData } from "../types/lankaIoc";
import type {
  BrentIntradayData,
  CommodityHistoryData,
  GlobalOilKpisData,
  OilHistoryPoint,
} from "../types/oil";
import { parseCsvDateInfo, parseHistoricalCell } from "./formatters";
import { dashboardValidators, InvalidDashboardDataError } from "./dataValidation";

function assetUrl(relativePath: string): string {
  const base = import.meta.env.BASE_URL || "./";
  const normalizedBase = base.endsWith("/") ? base : `${base}/`;
  return `${normalizedBase}${relativePath.replace(/^\/+/, "")}`;
}

type DashboardFile = keyof typeof dashboardValidators;

async function fetchJson<File extends DashboardFile>(
  relativePath: File
): Promise<ReturnType<typeof dashboardValidators[File]>> {
  const response = await fetch(assetUrl(relativePath), { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`Failed to load ${relativePath} (HTTP ${response.status})`);
  }
  let payload: unknown;
  try {
    payload = await response.json();
  } catch (error) {
    if (error instanceof SyntaxError) throw new InvalidDashboardDataError(relativePath, "valid JSON");
    throw error;
  }
  return dashboardValidators[relativePath](payload, relativePath) as ReturnType<typeof dashboardValidators[File]>;
}

/**
 * RFC-4180 CSV line parser supporting quoted commas and escaped double quotes.
 */
function parseCsvMatrix(csvText: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = "";
  let inQuotes = false;

  const clean = csvText.replace(/^\uFEFF/, "");

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          currentField += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        currentField += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      currentRow.push(currentField);
      currentField = "";
    } else if (ch === "\r") {
      if (clean[i + 1] === "\n") i += 1;
      currentRow.push(currentField);
      if (currentRow.length > 1 || currentRow[0] !== "") {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = "";
    } else if (ch === "\n") {
      currentRow.push(currentField);
      if (currentRow.length > 1 || currentRow[0] !== "") {
        rows.push(currentRow);
      }
      currentRow = [];
      currentField = "";
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }
  return rows;
}

export async function fetchCurrentRates(): Promise<CurrentRatesData> {
  return fetchJson("data/current_rates.json");
}

export function fetchLankaIocPrices(): Promise<LankaIocPricesData> {
  return fetchJson("data/lanka_ioc_prices.json");
}

export async function fetchPipelineStatus(): Promise<PipelineStatusData> {
  return fetchJson("data/pipeline_status.json");
}

export async function fetchTrendsKpis(): Promise<TrendsKpisData> {
  return fetchJson("data/trends_kpis.json");
}

export async function fetchAggregatedArchives(): Promise<{
  monthly: MonthlyAggregatedData;
  annual: AnnualAggregatedData;
}> {
  const [monthly, annual] = await Promise.all([
    fetchJson("data/monthly_aggregated.json"),
    fetchJson("data/annual_aggregated.json"),
  ]);
  return { monthly, annual };
}

export function exportTabularCsv(
  headers: string[],
  rows: string[][],
  filename: string
): void {
  const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const lines = [
    headers.map(escapeCell).join(","),
    ...rows.map((r) => r.map(escapeCell).join(",")),
  ];
  const content = lines.join("\r\n") + "\r\n";
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export async function fetchGlobalOilBundle(): Promise<{
  kpis: GlobalOilKpisData;
  history: CommodityHistoryData;
}> {
  const [kpis, history] = await Promise.all([
    fetchJson("data/global_oil_kpis.json"),
    fetchJson("data/brent_history.json"),
  ]);
  if (!kpis.comparison_table.some(({ id }) => id === "brent")) {
    throw new InvalidDashboardDataError("data/global_oil_kpis.json.comparison_table", "a Brent benchmark");
  }
  for (const { id } of kpis.comparison_table) {
    if (!history.series[id]?.length) {
      throw new InvalidDashboardDataError(`data/brent_history.json.series.${id}`, "at least one daily price");
    }
  }
  return { kpis, history };
}

export function fetchBrentIntraday(): Promise<BrentIntradayData> {
  return fetchJson("data/brent_intraday.json");
}

export function exportOilSeriesToCsv(
  points: OilHistoryPoint[],
  commodityName: string,
  unit: string,
  filename: string
): void {
  const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const header = [escapeCell("Date"), escapeCell(`${commodityName} (${unit})`)].join(",");
  const lines = points.map((pt) => [escapeCell(pt.time), escapeCell(String(pt.value))].join(","));
  const content = [header, ...lines].join("\r\n") + "\r\n";

  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export function exportChartSeriesToCsv(
  points: ChartSeriesPoint[],
  codes: string[],
  metric: "val" | "pct",
  filename: string
): void {
  const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const suffix = metric === "val" ? "(LKR)" : "(% Change)";
  const header = [
    escapeCell("Date"),
    escapeCell("Revision Label"),
    ...codes.map((c) => escapeCell(`${c} ${suffix}`)),
  ].join(",");

  const lines = points.map((pt) => {
    const source = metric === "val" ? pt.prices : pt.pct_change;
    return [
      escapeCell(pt.date),
      escapeCell(pt.date_label),
      ...codes.map((c) => {
        const val = source[c];
        return escapeCell(val === null || val === undefined ? "" : String(val));
      }),
    ].join(",");
  });

  const content = [header, ...lines].join("\r\n") + "\r\n";
  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}

export async function fetchArchiveBundle(): Promise<{
  meta: ArchiveMetaData;
  headers: string[];
  rows: ArchiveRow[];
}> {
  const [meta, csvResponse] = await Promise.all([
    fetchJson("data/archive_meta.json"),
    fetch(assetUrl("cpc_petroleum_prices_original.csv"), { cache: "no-cache" }),
  ]);

  if (!csvResponse.ok) {
    throw new Error(`Failed to load CSV archive (HTTP ${csvResponse.status})`);
  }

  const csvText = await csvResponse.text();
  const matrix = parseCsvMatrix(csvText);
  if (matrix.length < 2) {
    throw new Error("CSV archive is empty");
  }

  const headers = matrix[0];
  const valueCols = headers.slice(1);

  const rows: ArchiveRow[] = matrix.slice(1).map((cells, idx) => {
    const dateLabel = cells[0] ?? "";
    const { isoDate, year } = parseCsvDateInfo(dateLabel);
    const unpublishedColumns = meta.unpublished_columns?.[dateLabel];
    const rawValues: Record<string, string> = {};
    const numericValues: Record<string, number | null> = {};

    valueCols.forEach((col, colIdx) => {
      const raw = unpublishedColumns?.includes(col) ? "" : cells[colIdx + 1] ?? "";
      rawValues[col] = raw;
      numericValues[col] = parseHistoricalCell(raw);
    });

    return {
      id: `${idx}-${dateLabel}`,
      index: idx,
      dateLabel,
      isoDate,
      year,
      isLatest: idx === 0,
      rawValues,
      numericValues,
    };
  });

  return { meta, headers, rows };
}

export function exportRowsToCsv(
  rows: ArchiveRow[],
  columns: { csvColumn: string; label: string }[],
  filename: string
): void {
  const escapeCell = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const headerLine = [escapeCell("Date"), ...columns.map((c) => escapeCell(c.csvColumn))].join(",");
  const bodyLines = rows.map((row) =>
    [
      escapeCell(row.dateLabel),
      ...columns.map((c) => escapeCell(row.rawValues[c.csvColumn] ?? "")),
    ].join(",")
  );
  const content = [headerLine, ...bodyLines].join("\r\n") + "\r\n";

  const blob = new Blob([content], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
