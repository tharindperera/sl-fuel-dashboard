import type {
  AllTimeHighEntry,
  AllTimeLowEntry,
  AnnualAggregatedData,
  AnnualAggregatedRow,
  AnnualGradeMetrics,
  ArchiveMetaData,
  ArchiveProductMeta,
  ChartSeriesPoint,
  CurrentRateProduct,
  CurrentRatesData,
  GradeSummaryStats,
  LatestTariffEntry,
  MonthlyAggregatedData,
  MonthlyAggregatedRow,
  PipelineStatusData,
  TrendsKpisData,
} from "../types/fuel";
import { LANKA_IOC_GRADES, LANKA_IOC_SOURCE, type LankaIocPricesData, type LankaIocQuote, type LankaIocRevision } from "../types/lankaIoc";
import type {
  BrentIntradayData,
  CommodityComparisonRow,
  CommodityHistoryData,
  GlobalOilKpisData,
  OilExtremum,
  OilHistoryPoint,
  OilTrendOutlook,
} from "../types/oil";
import { parseCsvDateInfo } from "./formatters";
import { ALL_GRADE_CODES } from "./gradeMeta";

export class InvalidDashboardDataError extends Error {
  constructor(public readonly field: string, expected: string) {
    super(`Invalid dashboard data at ${field}. Expected ${expected}.`);
    this.name = "InvalidDashboardDataError";
  }
}

type Validator<T> = (value: unknown, path: string) => T;

function invalid(path: string, expected: string): never {
  throw new InvalidDashboardDataError(path, expected);
}

function jsonObject(value: unknown, path: string): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) invalid(path, "an object");
  return value as Record<string, unknown>;
}

function objectOf<T extends object>(schema: { [K in keyof T]-?: Validator<T[K]> }): Validator<T> {
  const fields: [string, Validator<unknown>][] = Object.entries(schema);
  return (value, path) => {
    const input = jsonObject(value, path);
    for (const [name, validate] of fields) {
      validate(Object.hasOwn(input, name) ? input[name] : undefined, `${path}.${name}`);
    }
    return input as T;
  };
}

function recordOf<T>(validate: Validator<T>): Validator<Record<string, T>> {
  return (value, path) => {
    const input = jsonObject(value, path);
    for (const [key, item] of Object.entries(input)) validate(item, `${path}[${JSON.stringify(key)}]`);
    return input as Record<string, T>;
  };
}

function arrayOf<T>(validate: Validator<T>, order?: (item: T) => string | number): Validator<T[]> {
  return (value, path) => {
    if (!Array.isArray(value)) invalid(path, "an array");
    let previous: string | number | undefined;
    for (let index = 0; index < value.length; index += 1) {
      const itemPath = `${path}[${index}]`;
      const item = validate(value[index], itemPath);
      if (order) {
        const key = order(item);
        if (previous !== undefined && key <= previous) invalid(itemPath, "a timestamp later than the previous entry");
        previous = key;
      }
    }
    return value as T[];
  };
}

const optional = <T>(validate: Validator<T>): Validator<T | undefined> =>
  (value, path) => value === undefined ? undefined : validate(value, path);
const nullable = <T>(validate: Validator<T>): Validator<T | null> =>
  (value, path) => value === null ? null : validate(value, path);

function oneOf<T extends string>(...choices: T[]): Validator<T> {
  return (value, path) => choices.find((choice) => choice === value) ?? invalid(path, choices.join(" or "));
}

const text: Validator<string> = (value, path) =>
  typeof value === "string" ? value : invalid(path, "text");
const flag: Validator<boolean> = (value, path) =>
  typeof value === "boolean" ? value : invalid(path, "a boolean");
const number: Validator<number> = (value, path) =>
  typeof value === "number" && Number.isFinite(value) ? value : invalid(path, "a finite number");
const count: Validator<number> = (value, path) =>
  typeof value === "number" && Number.isSafeInteger(value) && value >= 0 ? value : invalid(path, "a non-negative integer");
const precision: Validator<number> = (value, path) => {
  const decimals = count(value, path);
  return decimals <= 100 ? decimals : invalid(path, "a decimal precision from 0 to 100");
};

const clockTime = /^(?:[01]\d|2[0-3]):[0-5]\d$/;
const isoTimestamp = /^\d{4}-\d{2}-\d{2}T(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d+)?)?(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/;

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const date: Validator<string> = (value, path) =>
  typeof value === "string" && isCalendarDate(value) ? value : invalid(path, "a calendar date in YYYY-MM-DD format");
const revisionDateLabel: Validator<string> = (value, path) => {
  const label = text(value, path);
  const { isoDate, year } = parseCsvDateInfo(label);
  return year && isCalendarDate(isoDate) ? label : invalid(path, "a calendar date in DD.MM.YYYY format");
};
const timestamp: Validator<string> = (value, path) =>
  typeof value === "string" && isoTimestamp.test(value) && isCalendarDate(value.slice(0, 10)) && Number.isFinite(Date.parse(value))
    ? value : invalid(path, "an ISO timestamp with a time zone");
const month: Validator<string> = (value, path) =>
  typeof value === "string" && /^\d{4}-(?:0[1-9]|1[0-2])$/.test(value) ? value : invalid(path, "a month in YYYY-MM format");
const time: Validator<string> = (value, path) =>
  typeof value === "string" && clockTime.test(value) ? value : invalid(path, "a time in HH:mm format");
const epochSeconds: Validator<number> = (value, path) =>
  typeof value === "number" && Number.isSafeInteger(value) && Math.abs(value) <= 8.64e12
    ? value : invalid(path, "a valid Unix timestamp in seconds");

const category = oneOf("White Oil", "Black Oil");
const productFields = { code: text, csv_column: text, full_name: text, category };
const productMeta = objectOf<ArchiveProductMeta>({ ...productFields, segment: text });
const tariffAmounts = { price_lkr: number, previous_price_lkr: number, delta_lkr: number, delta_pct: number };
const currentProduct = objectOf<CurrentRateProduct>({
  ...productFields, ...tariffAmounts, display_order: count, unit: text,
  effective_from_date: date, effective_from_time: time,
  change_direction: oneOf("up", "down", "unchanged"),
});

const currentRates = objectOf<CurrentRatesData>({
  last_checked_sl: timestamp, last_checked_utc: timestamp, latest_revision_date: date, active_period_label: text,
  latest_white_oil_change_date: optional(date),
  categories: objectOf<CurrentRatesData["categories"]>({
    "White Oil": arrayOf(currentProduct), "Black Oil": arrayOf(currentProduct),
  }),
});

const iocPrice: Validator<number> = (value, path) => {
  const price = number(value, path);
  return price >= 1 && price <= 100_000 ? price : invalid(path, "a price from 1 to 100,000 LKR");
};
const iocQuote = objectOf<LankaIocQuote>({ price_lkr: iocPrice, effective_from_date: date, effective_from_time: nullable(time) });
const iocQuotes = objectOf<LankaIocRevision["prices"]>(Object.fromEntries(
  Object.keys(LANKA_IOC_GRADES).map((grade) => [grade, iocQuote])
) as Record<keyof LankaIocRevision["prices"], typeof iocQuote>);
const iocRevisions = arrayOf(objectOf<LankaIocRevision>({ observed_at_sl: timestamp, prices: iocQuotes }), (revision) => Date.parse(revision.observed_at_sl));
const lankaIoc = objectOf<LankaIocPricesData>({ source_url: oneOf(LANKA_IOC_SOURCE), last_checked_sl: timestamp, revisions: iocRevisions });

const pipelineStatus = objectOf<PipelineStatusData>({
  last_run_sl: timestamp, last_run_utc: timestamp, mode: text, update_applied: flag,
  new_revisions_added: arrayOf(revisionDateLabel), total_csv_rows: count, latest_revision_date: date, warnings: arrayOf(text),
});

const archiveMeta = objectOf<ArchiveMetaData>({
  first_record_year: count, first_record_date: date, latest_record_date: date,
  total_records: count, available_years: arrayOf(count), products: arrayOf(productMeta),
  unpublished_columns: optional(recordOf(arrayOf(text))),
});

const nullableNumber = nullable(number);
const prices = recordOf(nullableNumber);
const gradeStats = objectOf<GradeSummaryStats>({
  price_changes_last_12_months: count,
  ytd_change_lkr: number, ytd_change_pct: number, ytd_baseline_date: date, ytd_baseline_price_lkr: number,
  yoy_change_lkr: number, yoy_change_pct: number, yoy_baseline_date: date, yoy_baseline_price_lkr: number,
  min_12m_lkr: number, max_12m_lkr: number, avg_12m_lkr: number,
});
const trends = objectOf<TrendsKpisData>({
  active_tracking_count: count, all_grades_count: count, core_retail_codes: arrayOf(text),
  latest_revision_date: date,
  latest_tariffs: recordOf(objectOf<LatestTariffEntry>({
    ...tariffAmounts, code: text, full_name: text, category, is_core_retail: flag,
    status: oneOf("increased", "decreased", "no_change"), last_changed_date: date, days_since_last_change: count,
  })),
  all_time_high: recordOf(objectOf<AllTimeHighEntry>({ price_lkr: number, dates: arrayOf(date), latest_date: date })),
  all_time_low: recordOf(objectOf<AllTimeLowEntry>({ price_lkr: number, date, dates: arrayOf(date) })),
  summary_stats: objectOf<TrendsKpisData["summary_stats"]>({
    revisions_last_12_months: count, grades: recordOf(gradeStats),
  }),
  chart_series: arrayOf(objectOf<ChartSeriesPoint>({ date, date_label: text, prices, pct_change: prices })),
});

const aggregateFields = {
  generated_at_sl: timestamp, generated_at_utc: timestamp, latest_revision_date: date, products: arrayOf(productMeta),
};
const monthly = objectOf<MonthlyAggregatedData>({
  ...aggregateFields, total_months: count, available_years: arrayOf(count),
  months: arrayOf(objectOf<MonthlyAggregatedRow>({
    month, label: text, year: count, month_num: count, prices, simple_avg: prices, mom_pct_change: prices,
    revisions_in_month: count, is_partial_month: flag,
  })),
});
const annual = objectOf<AnnualAggregatedData>({
  ...aggregateFields, total_years: count,
  years: arrayOf(objectOf<AnnualAggregatedRow>({
    year: count, months_covered: count, revisions_in_year: count, is_ytd: flag,
    grades: recordOf(objectOf<AnnualGradeMetrics>({
      avg_price: nullableNumber, min_price: nullableNumber, max_price: nullableNumber, yoy_pct_change: nullableNumber,
    })),
  })),
});

const oilExtremum = objectOf<OilExtremum>({ value: number, date });
const oilRange = { all_time_high: oilExtremum, all_time_low: oilExtremum, historical_range: text };
const provisional = { official_latest_date: optional(date), provisional_source: optional(nullable(text)) };
const globalOil = objectOf<GlobalOilKpisData>({
  ...oilRange, ...provisional, has_provisional_data: optional(flag), actual_price: number, previous_close: number,
  daily_change: number, daily_change_pct: number, monthly_change_pct: number, yearly_change_pct: number,
  latest_observation_date: date, unit: text, frequency: text, benchmark_label: text, source_attribution: text,
  last_updated_utc: timestamp, last_updated_sl: timestamp, index_sync_label: text,
  trend_outlook: objectOf<OilTrendOutlook>({
    projected_price: number, ema_20: number, ema_50: number, reference_current: number,
    signal: oneOf("bullish", "bearish"), label: text, badge: text, subtitle: text, methodology: text,
  }),
  comparison_table: arrayOf(objectOf<CommodityComparisonRow>({
    ...oilRange, ...provisional, is_provisional: optional(flag),
    id: oneOf("wti", "brent", "natgas", "gasoline", "heating_oil"), name: text, symbol: text,
    fred_series_id: text, unit: text, decimals: precision, is_primary: flag, price: number,
    previous_close: number, change: number, day_pct: number, month_pct: number, year_pct: number,
    first_date: date, latest_date: date, updated_label: text,
  })),
});
const oilHistory = objectOf<CommodityHistoryData>({
  primary_id: text, last_updated_utc: timestamp, source_attribution: text, official_latest_dates: optional(recordOf(date)),
  series: recordOf(arrayOf(objectOf<OilHistoryPoint>({ time: date, value: number }), (point) => point.time)),
});
const intraday = objectOf<BrentIntradayData>({
  enabled: flag, symbol: text, source: nullable(text), last_updated_utc: timestamp,
  points: arrayOf(objectOf<BrentIntradayData["points"][number]>({ time: epochSeconds, value: number }), (point) => point.time),
});

export const dashboardValidators = {
  "data/current_rates.json": currentRates,
  "data/lanka_ioc_prices.json": (value: unknown, path: string) => {
    const dataset = lankaIoc(value, path);
    const latest = dataset.revisions.at(-1);
    if (!latest) invalid(`${path}.revisions`, "at least one verified price list");
    if (Date.parse(latest.observed_at_sl) > Date.parse(dataset.last_checked_sl)) {
      invalid(`${path}.last_checked_sl`, "a timestamp at or after the latest observation");
    }
    return dataset;
  },
  "data/pipeline_status.json": pipelineStatus,
  "data/archive_meta.json": archiveMeta,
  "data/trends_kpis.json": (value: unknown, path: string) => {
    const result = trends(value, path);
    if (!ALL_GRADE_CODES.some((code) => result.latest_tariffs[code] && result.summary_stats.grades[code])) {
      invalid(`${path}.summary_stats.grades`, "statistics for at least one tracked fuel grade");
    }
    return result;
  },
  "data/monthly_aggregated.json": monthly,
  "data/annual_aggregated.json": annual,
  "data/global_oil_kpis.json": globalOil,
  "data/brent_history.json": oilHistory,
  "data/brent_intraday.json": intraday,
};
