import type { CommodityComparisonRow, CommodityHistoryData } from "../types/oil";

export type OilAggregateMode = "monthly" | "annual";

interface OilPeriodStats {
  average: number;
  min: number;
  max: number;
  count: number;
  provisionalCount: number;
  changePct: number | null;
}

export interface OilAggregatePeriod {
  key: string;
  label: string;
  isInProgress: boolean;
  commodities: Record<string, OilPeriodStats | undefined>;
}

const monthFormat = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

function previousPeriodKey(key: string): string {
  const year = Number(key.slice(0, 4));
  if (key.length === 4) return String(year - 1);
  const month = Number(key.slice(5));
  return month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, "0")}`;
}

export function buildOilAggregatePeriods(
  history: CommodityHistoryData,
  commodities: readonly CommodityComparisonRow[],
  mode: OilAggregateMode
): OilAggregatePeriod[] {
  const monthly = mode === "monthly";
  const keyLength = monthly ? 7 : 4;
  const currentPeriod = history.last_updated_utc.slice(0, keyLength);
  const periods = new Map<string, OilAggregatePeriod>();

  for (const commodity of commodities) {
    const officialThrough = history.official_latest_dates?.[commodity.id] ?? commodity.official_latest_date;
    const buckets = new Map<string, { total: number; min: number; max: number; count: number; provisionalCount: number }>();

    for (const point of history.series[commodity.id] ?? []) {
      if (!Number.isFinite(point.value)) continue;
      const key = point.time.slice(0, keyLength);
      const bucket = buckets.get(key) ?? {
        total: 0, min: point.value, max: point.value, count: 0, provisionalCount: 0,
      };
      bucket.total += point.value;
      bucket.min = Math.min(bucket.min, point.value);
      bucket.max = Math.max(bucket.max, point.value);
      bucket.count += 1;
      if (officialThrough && point.time > officialThrough) bucket.provisionalCount += 1;
      buckets.set(key, bucket);
    }

    for (const [key, { total, min, max, count, provisionalCount }] of buckets) {
      const average = total / count;
      const previous = buckets.get(previousPeriodKey(key));
      const previousAverage = previous ? previous.total / previous.count : 0;
      const period = periods.get(key) ?? {
        key,
        label: monthly ? monthFormat.format(new Date(`${key}-01T00:00:00Z`)) : key,
        isInProgress: key === currentPeriod,
        commodities: {},
      };

      period.commodities[commodity.id] = {
        average,
        min,
        max,
        count,
        provisionalCount,
        changePct: previousAverage === 0 ? null : ((average - previousAverage) / previousAverage) * 100,
      };
      periods.set(key, period);
    }
  }

  return [...periods.values()].sort((a, b) => a.key.localeCompare(b.key));
}
