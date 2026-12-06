import { useLanguage } from "../i18n/locale";
import { useState } from "react";
import { AlertCircle, ArrowDown, ArrowUp, Info, RefreshCw } from "lucide-react";
import type { ThemeMode } from "../hooks/useTheme";
import type {
  BrentIntradayData,
  CommodityHistoryData,
  GlobalOilKpisData,
} from "../types/oil";
import { ArchiveSkeleton } from "../components/home/SkeletonGrid";
import { OptionalDataIssue } from "../components/layout/OptionalDataIssue";
import { BenchmarkSpecsSheet } from "../components/oil/BenchmarkSpecsSheet";
import { CommodityComparisonTable } from "../components/oil/CommodityComparisonTable";
import { OilAggregatedPriceViews } from "../components/oil/OilAggregatedPriceViews";
import { OilChartCard } from "../components/oil/OilChartCard";
import { formatColomboDate, formatColomboTimestamp } from "../utils/formatters";

interface GlobalOilPageProps {
  kpis: GlobalOilKpisData | null;
  history: CommodityHistoryData | null;
  intraday: BrentIntradayData | null;
  loading: boolean;
  error: Error | null;
  onRetry: () => void;
  intradayError: Error | null;
  onRetryIntraday: () => void;
  theme: ThemeMode;
}

const kpiHover = "transition-[border-color,box-shadow,translate] duration-200 hover:border-sky-400 hover:shadow-md motion-safe:hover:-translate-y-0.5 dark:hover:border-sky-500/70 dark:hover:shadow-sky-950/60";

function formatSignedChange(value: number): string {
  return `${value >= 0 ? "+" : ""}${value.toFixed(2)}`;
}

export function GlobalOilPage({
  kpis,
  history,
  intraday,
  loading,
  error,
  onRetry,
  intradayError,
  onRetryIntraday,
  theme,
}: GlobalOilPageProps) {
  const { t, label, dataError, locale } = useLanguage();
  const [selectedCommodity, setSelectedCommodity] = useState("brent");

  if (loading) {
    return <ArchiveSkeleton label={t("Loading global oil prices")} />;
  }

  if (error || !kpis || !history) {
    return (
      <div className="rounded-lg border border-red-200 bg-white p-8 text-center shadow-xs dark:border-red-900/60 dark:bg-slate-900">
        <AlertCircle className="mx-auto h-10 w-10 text-red-600 dark:text-red-400" />
        <h2 className="mt-3 font-heading text-xl font-bold text-slate-900 dark:text-white">
          {t("Unable to load Global Crude Oil benchmarks")}
        </h2>
        <p className="mt-1.5 break-words text-sm text-slate-500 dark:text-slate-400">
          {dataError(error, t("Global oil data files are currently unavailable."))}
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded bg-brand-primary px-4 py-2 text-xs font-bold uppercase tracking-wider text-white hover:bg-brand-primary-hover"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{t("Retry")}</span>
        </button>
      </div>
    );
  }

  const brentQuote = kpis.comparison_table.find((row) => row.id === "brent");
  const officialThrough = kpis.official_latest_date ?? brentQuote?.official_latest_date;
  const isProvisional = officialThrough
    ? kpis.latest_observation_date > officialThrough
    : brentQuote?.is_provisional === true;
  const quoteSource = isProvisional
    ? label(brentQuote?.provisional_source ?? "Market feed")
    : "U.S. EIA / FRED";
  const priceChanges = [
    {
      label: t("Daily change"),
      value: kpis.daily_change,
      unit: "",
      period: t("{value}% latest session", { value: formatSignedChange(kpis.daily_change_pct) }),
    },
    {
      label: t("Monthly"),
      value: kpis.monthly_change_pct,
      unit: "%",
      period: t("Past 30 days"),
    },
    {
      label: t("Yearly"),
      value: kpis.yearly_change_pct,
      unit: "%",
      period: t("Past 52 weeks"),
    },
  ];

  const handleSelectCommodity = (id: string) => {
    setSelectedCommodity(id);
    document.getElementById("oil-chart-section")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-8">
      {/* Benchmark overview */}
      <section className="flex flex-col justify-between gap-6 border-b-2 border-slate-900 pb-6 lg:flex-row lg:items-end dark:border-slate-700">
        <div className="min-w-0 space-y-2.5">
          <p className="font-heading text-xs font-bold uppercase tracking-widest text-brand-primary dark:text-sky-400">
            {t("Global Energy Benchmarks")}
          </p>

          <h1 className="font-heading text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-slate-900 dark:text-white">
            {t("Brent Crude Oil")}
          </h1>

          <p className="max-w-3xl text-sm sm:text-base text-slate-600 dark:text-slate-300">
            {t("Global benchmark tracking, interactive historical trajectory, benchmark specifications, and cross-commodity pricing comparison.")}
          </p>
        </div>

        <div className="flex max-w-full flex-wrap items-baseline gap-x-3 gap-y-1 self-start rounded border border-gray-200 bg-slate-100 px-3 py-2 font-heading text-xs font-semibold lg:max-w-[33%] lg:shrink-0 lg:self-end dark:border-slate-800 dark:bg-slate-800/80">
          <span className="wrap-anywhere text-[10px] uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {t("Benchmark")}
          </span>
          <span className="wrap-anywhere font-bold text-slate-900 dark:text-white">{label(kpis.benchmark_label)}</span>
        </div>
      </section>

      <section className="space-y-3.5" aria-labelledby="brent-quote">
        <div className={`overflow-hidden rounded-lg border border-gray-200 bg-white shadow-xs md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] dark:border-slate-800 dark:bg-slate-900 ${kpiHover}`}>
          <div className="flex flex-col justify-center px-4 py-3.5 sm:px-5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2
                id="brent-quote"
                className="font-heading text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400"
              >
                {t("Latest Brent quote")}
              </h2>
              {isProvisional && (
                <span className="rounded bg-amber-100 px-1.5 py-0.5 font-heading text-[11px] font-bold text-amber-800 dark:bg-amber-950/60 dark:text-amber-300">
                  {t("Provisional")}
                </span>
              )}
            </div>
            <div className="mt-1 flex flex-wrap items-baseline gap-x-2">
              <span className="tabular-nums font-heading text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                ${kpis.actual_price.toFixed(2)}
              </span>
              <span className="text-xs text-slate-600 dark:text-slate-400">{t("USD per barrel")}</span>
            </div>
          </div>
          <dl className="grid grid-cols-2 items-start gap-x-4 gap-y-2.5 border-t border-gray-200 bg-slate-50 px-4 py-3.5 text-xs text-slate-600 sm:px-5 md:content-center md:border-l md:border-t-0 xl:grid-cols-4 dark:border-slate-800 dark:bg-slate-800/35 dark:text-slate-400">
            <div>
              <dt>{t("Quote date")}</dt>
              <dd className="mt-0.5 tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                <time dateTime={kpis.latest_observation_date}>
                  {formatColomboDate(kpis.latest_observation_date, locale)}
                </time>
              </dd>
            </div>
            <div>
              <dt>{t("Quote source")}</dt>
              <dd className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">{quoteSource}</dd>
            </div>
            <div>
              <dt>{t("Official EIA through")}</dt>
              <dd className="mt-0.5 tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                {officialThrough ? (
                  <time dateTime={officialThrough}>{formatColomboDate(officialThrough, locale)}</time>
                ) : (
                  t("Unavailable")
                )}
              </dd>
            </div>
            <div>
              <dt>{t("Last refreshed")}</dt>
              <dd className="mt-0.5 tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                <time dateTime={kpis.last_updated_sl}>
                  {formatColomboTimestamp(kpis.last_updated_sl, locale)}
                </time>
              </dd>
            </div>
          </dl>
        </div>

        <div className="grid grid-cols-1 gap-3.5 min-[360px]:grid-cols-2 lg:grid-cols-4">
          {priceChanges.map(({ label, value, unit, period }) => (
            <div
              key={label}
              className={`min-w-0 rounded-lg border border-gray-200 bg-white p-3 shadow-xs sm:p-4 dark:border-slate-800 dark:bg-slate-900 ${kpiHover}`}
            >
              <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                {label}
              </h3>
              <p
                className={`mt-1.5 flex flex-wrap items-center gap-1 tabular-nums font-heading text-2xl font-extrabold tracking-tight sm:text-3xl ${
                  value >= 0 ? "text-blue-700 dark:text-blue-400" : "text-red-600 dark:text-red-400"
                }`}
              >
                {value >= 0 ? (
                  <ArrowUp className="size-4 shrink-0" aria-hidden="true" />
                ) : (
                  <ArrowDown className="size-4 shrink-0" aria-hidden="true" />
                )}
                <span className="whitespace-nowrap">{formatSignedChange(value)}{unit}</span>
              </p>
              <p className="mt-1 tabular-nums text-xs text-slate-600 dark:text-slate-400">{period}</p>
            </div>
          ))}

          <div
            title={label(kpis.trend_outlook.methodology)}
            className={`min-w-0 rounded-lg border border-slate-900 bg-slate-900 p-3 text-white shadow-xs sm:p-4 dark:border-slate-700 dark:bg-slate-950 ${kpiHover}`}
          >
            <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-amber-300">
              {label(kpis.trend_outlook.label)}
            </h3>
            <p className="mt-1.5 tabular-nums font-heading text-2xl font-extrabold tracking-tight sm:text-3xl">
              ${kpis.trend_outlook.projected_price.toFixed(2)}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-amber-300">
              <Info className="size-3 shrink-0" aria-hidden="true" />
              <span className="min-w-0 wrap-anywhere">{label(kpis.trend_outlook.badge)}</span>
              <span className="sr-only">{label(kpis.trend_outlook.subtitle)}</span>
            </p>
          </div>
        </div>
      </section>

      {/* Interactive TradingView Lightweight Chart */}
      <OilChartCard
        commodities={kpis.comparison_table}
        selectedId={selectedCommodity}
        onSelectCommodity={setSelectedCommodity}
        seriesMap={history.series}
        intraday={intraday}
        theme={theme}
      />
      <OptionalDataIssue error={intradayError} onRetry={onRetryIntraday} />

      {/* Technical Data Sheet & Attribution */}
      <BenchmarkSpecsSheet kpis={kpis} />

      <OilAggregatedPriceViews
        history={history}
        commodities={kpis.comparison_table}
        selectedCommodity={selectedCommodity}
      />

      {/* Global Energy Commodities Comparison Table */}
      <CommodityComparisonTable
        rows={kpis.comparison_table}
        selectedId={selectedCommodity}
        onSelectCommodity={handleSelectCommodity}
        lastUpdatedUtc={kpis.last_updated_utc}
      />
    </div>
  );
}
