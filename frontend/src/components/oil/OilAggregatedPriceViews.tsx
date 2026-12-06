import { useLanguage } from "../../i18n/locale";
import { useId, useMemo, useState } from "react";
import { CalendarRange, ChevronDown, Download, Info, Layers, LineChart } from "lucide-react";
import type { CommodityComparisonRow, CommodityHistoryData } from "../../types/oil";
import { exportTabularCsv } from "../../utils/dataLoader";
import { buildOilAggregatePeriods, type OilAggregateMode } from "../../utils/oilAggregates";
import { AggregatedPriceChart, type AggregatedChartPoint } from "../archive/AggregatedPriceChart";

interface OilAggregatedPriceViewsProps {
  history: CommodityHistoryData;
  commodities: CommodityComparisonRow[];
  selectedCommodity: string;
}

const COMMODITY_COLORS: Record<CommodityComparisonRow["id"], string> = {
  brent: "#0055ff",
  wti: "#C8102E",
  natgas: "#d97706",
  gasoline: "#64748b",
  heating_oil: "#059669",
};

const PAGE_SIZE = 12;
const controlClass = "min-h-9 rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 focus-visible:outline-2 focus-visible:outline-brand-primary dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100";
const buttonClass = `${controlClass} inline-flex cursor-pointer items-center justify-center gap-1.5 hover:bg-slate-100 disabled:cursor-default disabled:opacity-50 dark:hover:bg-slate-700`;

function OilAggregatePanel({
  mode,
  history,
  commodities,
  selectedCommodity,
}: OilAggregatedPriceViewsProps & { mode: OilAggregateMode }) {
  const { t, label, language, month } = useLanguage();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [showChart, setShowChart] = useState(false);
  const [range, setRange] = useState("all");
  const [commodityFilter, setCommodityFilter] = useState("all");
  const [showAllColumns, setShowAllColumns] = useState(false);
  const [page, setPage] = useState(1);
  const monthly = mode === "monthly";
  const title = t(monthly ? "Monthly Price Aggregator" : "Annual Price Aggregator");
  const periodLabel = monthly ? "Month" : "Year";
  const changeLabel = monthly ? "MoM" : "YoY";
  const Icon = monthly ? CalendarRange : Layers;
  const periods = useMemo(
    () => open ? buildOilAggregatePeriods(history, commodities, mode) : [],
    [open, history, commodities, mode]
  );
  const years = [...new Set(periods.map((period) => period.key.slice(0, 4)))].reverse();
  const visibleCommodities = commodityFilter === "all" || showAllColumns
    ? commodities
    : commodities.filter((commodity) => commodity.id === commodityFilter);
  const recentYears = range === "5y" ? 5 : range === "10y" ? 10 : 0;
  const earliestYear = Number(years[0]) - recentYears + 1;
  const filteredPeriods = periods.filter((period) => {
    if (!visibleCommodities.some(({ id }) => period.commodities[id])) return false;
    if (range === "all") return true;
    const year = period.key.slice(0, 4);
    return recentYears ? Number(year) >= earliestYear : year === range;
  }).reverse();
  const totalPages = Math.max(1, Math.ceil(filteredPeriods.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filteredPeriods.slice(start, start + PAGE_SIZE);

  const chartSeries = useMemo(() => commodities.map((commodity) => ({
    code: commodity.id,
    shortLabel: commodity.name,
    unit: commodity.unit,
    decimals: commodity.decimals,
    color: COMMODITY_COLORS[commodity.id],
  })), [commodities]);
  const chartPoints = useMemo<AggregatedChartPoint[]>(() => {
    if (!showChart) return [];
    return periods.map((period) => ({
      key: period.key,
      label: period.label,
      prices: Object.fromEntries(commodities.map(({ id }) => [id, period.commodities[id]?.average ?? null])),
      pctChange: Object.fromEntries(commodities.map(({ id }) => [id, period.commodities[id]?.changePct ?? null])),
      provisionalCounts: Object.fromEntries(commodities.map(({ id }) => [id, period.commodities[id]?.provisionalCount ?? 0])),
    }));
  }, [commodities, periods, showChart]);

  const exportTable = () => {
    const headers = [
      periodLabel,
      "In progress",
      ...visibleCommodities.flatMap(({ name, unit }) => [
        `${name} Avg (${unit})`,
        `${name} Min (${unit})`,
        `${name} Max (${unit})`,
        `${name} ${changeLabel} %`,
        `${name} Observations`,
        `${name} Provisional Observations`,
      ]),
    ];
    const rows = filteredPeriods.map((period) => [
      period.key,
      period.isInProgress ? "Yes" : "No",
      ...visibleCommodities.flatMap(({ id, decimals }) => {
        const stats = period.commodities[id];
        return stats ? [
          stats.average.toFixed(decimals),
          stats.min.toFixed(decimals),
          stats.max.toFixed(decimals),
          stats.changePct?.toFixed(2) ?? "",
          String(stats.count),
          String(stats.provisionalCount),
        ] : ["", "", "", "", "", ""];
      }),
    ]);
    exportTabularCsv(headers, rows, `global_energy_${mode}_${range}_${commodityFilter}.csv`);
  };

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h3>
        <button
          id={`${id}-toggle`}
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={() => setOpen(!open)}
          className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary sm:px-7 sm:py-5 dark:hover:bg-slate-800/50"
        >
          <span className="flex min-w-0 items-start gap-3.5">
            <span className={`mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg ${
              monthly ? "bg-sky-50 text-brand-primary dark:bg-sky-950/50 dark:text-sky-400"
                : "bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200"
            }`}>
              <Icon className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 wrap-anywhere">
              <span className="block font-heading text-base font-bold tracking-tight text-slate-900 sm:text-xl dark:text-white">
                {title}
              </span>
              <span className="mt-0.5 block text-xs text-slate-600 sm:text-sm dark:text-slate-400">
                {t(monthly ? "Average daily prices by month" : "Average daily prices by calendar year")}
              </span>
            </span>
          </span>
          <span aria-hidden="true" className="inline-flex shrink-0 items-center gap-1.5 rounded border border-gray-200 bg-slate-50 px-2.5 py-1.5 font-heading text-xs font-bold uppercase tracking-wider text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <span className="hidden sm:inline">{t(open ? "Collapse" : "Expand")}</span>
            <ChevronDown className={`size-4 motion-safe:transition-transform ${open ? "rotate-180" : ""}`} />
          </span>
        </button>
      </h3>

      <div id={`${id}-panel`} hidden={!open} aria-labelledby={`${id}-toggle`}>
        {open && (
          <div className="space-y-4 border-t border-gray-200 p-4 sm:p-6 dark:border-slate-800">
            <p className="flex items-start gap-2 rounded-lg border border-sky-100 bg-sky-50 p-3 text-xs leading-relaxed text-slate-700 dark:border-sky-900/60 dark:bg-sky-950/30 dark:text-slate-300">
              <Info className="mt-0.5 size-4 shrink-0 text-brand-primary dark:text-sky-400" aria-hidden="true" />
              <span>
                {t("Averages use available daily prices and can include provisional quotes.")}
                {" "}{t(monthly ? "MTD means month to date." : "YTD means year to date.")}
              </span>
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                aria-label={t(monthly ? "Filter monthly year" : "Filter annual range")}
                value={range}
                onChange={(event) => {
                  setRange(event.target.value);
                  setPage(1);
                }}
                className={controlClass}
              >
                <option value="all">{t("All years")}</option>
                {!monthly && <><option value="10y">{t("Last 10 years")}</option><option value="5y">{t("Last 5 years")}</option></>}
                {years.map((year) => <option key={year} value={year}>{year}</option>)}
              </select>
              <select
                aria-label={t(monthly ? "Filter monthly commodity" : "Filter annual commodity")}
                value={commodityFilter}
                onChange={(event) => {
                  setCommodityFilter(event.target.value);
                  setShowAllColumns(false);
                  setPage(1);
                }}
                className={`${controlClass} max-w-full`}
              >
                <option value="all">{t("All commodities")}</option>
                {commodities.map(({ id, name }) => <option key={id} value={id}>{label(name)}</option>)}
              </select>
              {commodityFilter !== "all" && (
                <button
                  type="button"
                  className={buttonClass}
                  onClick={() => {
                    setShowAllColumns(!showAllColumns);
                    setPage(1);
                  }}
                >
                  {t(showAllColumns ? "Focus selected" : "Show all columns")}
                </button>
              )}
              <div className="flex max-w-full min-w-0 flex-wrap gap-2 sm:ml-auto">
                <button type="button" className={buttonClass} onClick={exportTable} disabled={!filteredPeriods.length}>
                  <Download className="size-4" aria-hidden="true" />
                  {t("Export CSV")}
                </button>
                <button
                  type="button"
                  aria-expanded={showChart}
                  aria-controls={`${id}-chart`}
                  className={`${buttonClass} ${showChart ? "border-brand-primary dark:border-sky-500" : ""}`}
                  onClick={() => setShowChart(!showChart)}
                  disabled={!periods.length}
                >
                  <LineChart className="size-4" aria-hidden="true" />
                  {t(showChart ? "Hide Price Chart" : "Show Price Chart")}
                </button>
              </div>
            </div>

            {pageRows.length ? (
              <>
                <div
                  tabIndex={0}
                  role="region"
                  aria-label={t("{title} table", { title })}
                  className="overflow-x-auto rounded-lg border border-gray-200 focus-visible:outline-2 focus-visible:outline-brand-primary dark:border-slate-800"
                >
                  <table className="w-full min-w-max border-collapse text-left text-xs sm:text-sm">
                    <caption className="sr-only">{t(monthly ? "Monthly average prices" : "Annual average prices")}</caption>
                    <thead className="bg-slate-50 font-heading text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                      <tr>
                        <th scope="col" className="px-4 py-3">{t(periodLabel)}</th>
                        {visibleCommodities.map(({ id, name, unit }) => (
                          <th key={id} scope="col" className="px-4 py-3 text-right">
                            {label(name)}
                            <span className="block text-[11px] font-normal text-slate-600 dark:text-slate-400">{unit}</span>
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                      {pageRows.map((period) => (
                        <tr key={period.key} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                          <th scope="row" className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900 dark:text-white">
                            {monthly && language !== "en" ? month(period.key) : period.label}
                            {period.isInProgress && <span className="ml-2 text-xs font-normal text-brand-primary dark:text-sky-400">{t(monthly ? "MTD" : "YTD")}</span>}
                          </th>
                          {visibleCommodities.map(({ id, decimals }) => (
                            <td
                              key={id}
                              className="tabular-nums whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-900 dark:text-white"
                            >
                              {period.commodities[id]?.average.toFixed(decimals) ?? "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <span aria-live="polite">
                    {t(monthly ? "{from}–{to} of {total} months" : "{from}–{to} of {total} years", {
                      from: start + 1,
                      to: start + pageRows.length,
                      total: filteredPeriods.length,
                    })}
                  </span>
                  <div className="flex gap-2">
                    <button type="button" className={buttonClass} disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>{t("Previous")}</button>
                    <button type="button" className={buttonClass} disabled={currentPage >= totalPages} onClick={() => setPage(currentPage + 1)}>{t("Next")}</button>
                  </div>
                </div>
              </>
            ) : (
              <p className="rounded-lg border border-dashed border-gray-300 p-6 text-center text-sm text-slate-600 dark:border-slate-700 dark:text-slate-400">
                {t("No price observations are available for this period.")}
              </p>
            )}

            <div id={`${id}-chart`} hidden={!showChart}>
              {showChart && (
                <AggregatedPriceChart
                  mode={mode}
                  pointsChronological={chartPoints}
                  commoditySeries={chartSeries}
                  defaultCommodity={commodityFilter === "all" ? selectedCommodity : commodityFilter}
                />
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function OilAggregatedPriceViews(props: OilAggregatedPriceViewsProps) {
  const { t } = useLanguage();
  return (
    <section aria-labelledby="oil-aggregated-views-heading" className="space-y-4">
      <h2 id="oil-aggregated-views-heading" className="flex items-center gap-2.5 px-1 font-heading text-sm font-bold uppercase tracking-widest text-slate-600 dark:text-slate-400">
        <span className="size-2.5 rounded-sm bg-brand-primary dark:bg-sky-400" aria-hidden="true" />
        {t("Aggregated Price Views")}
      </h2>
      <OilAggregatePanel {...props} mode="monthly" />
      <OilAggregatePanel {...props} mode="annual" />
    </section>
  );
}
