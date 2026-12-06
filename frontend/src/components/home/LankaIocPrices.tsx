import { useId } from "react";
import { ChevronDown, Fuel, LoaderCircle, RefreshCw } from "lucide-react";
import { useLanguage } from "../../i18n/locale";
import type { CurrentRatesData } from "../../types/fuel";
import type { LankaIocPricesData } from "../../types/lankaIoc";
import { formatColomboTimestamp } from "../../utils/formatters";
import { lankaIocRateCards } from "../../utils/lankaIocPrices";
import { LankaIocComparison } from "./LankaIocComparison";
import { RateCard } from "./RateCard";

export interface LankaIocPricesProps {
  cpc: CurrentRatesData;
  data: LankaIocPricesData | null;
  loading: boolean;
  error: Error | null;
  reload: () => void;
  open: boolean;
  onToggle: () => void;
}

export function LankaIocPrices({ cpc, data, loading, error, reload, open, onToggle }: LankaIocPricesProps) {
  const { t, locale, dataError } = useLanguage();
  const id = useId();
  const current = data?.revisions.at(-1);
  const previous = data?.revisions.at(-2);

  return (
    <section aria-labelledby={`${id}-heading`} className="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <h2 id={`${id}-heading`}>
        <button
          type="button"
          aria-controls={`${id}-panel`}
          aria-expanded={open}
          onClick={onToggle}
          className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-4 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary sm:px-7 sm:py-5 dark:hover:bg-slate-800/50"
        >
          <span className="flex min-w-0 items-start gap-3.5">
            <span className="mt-0.5 grid size-9 shrink-0 place-items-center rounded-lg bg-sky-50 text-brand-primary dark:bg-sky-950/50 dark:text-sky-400">
              <Fuel className="size-4" aria-hidden="true" />
            </span>
            <span className="min-w-0 wrap-anywhere">
              <span className="block font-heading text-lg font-bold leading-snug tracking-tight text-slate-900 sm:text-xl dark:text-white">{t("Lanka IOC Prices")}</span>
              <span className="mt-0.5 block text-sm font-normal text-slate-600 dark:text-slate-400">{t("Retail fuel prices, revision changes and CPC comparison")}</span>
            </span>
          </span>
          <span aria-hidden="true" className="inline-flex shrink-0 items-center gap-2 rounded border border-gray-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 sm:px-3 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <span className="hidden sm:inline">{t(open ? "Collapse" : "Expand")}</span>
            <ChevronDown className={`size-4 transition-transform motion-reduce:transition-none ${open ? "rotate-180" : ""}`} />
          </span>
        </button>
      </h2>

      <div id={`${id}-panel`} hidden={!open} className="space-y-5 border-t border-gray-200 p-4 sm:space-y-6 sm:p-7 dark:border-slate-800">
        {open && (
          <>
            {loading && (
              <p role="status" className="flex items-center gap-2 text-sm text-slate-600 dark:text-slate-400">
                <LoaderCircle className="size-4 motion-safe:animate-spin" aria-hidden="true" />
                {t("Loading Lanka IOC prices")}
              </p>
            )}

            {error && (
              <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <div className="min-w-0 break-words">
                  <p className="font-semibold">{t("Unable to load Lanka IOC prices")}</p>
                  <p>{dataError(error, t("Data file is currently unavailable."))}</p>
                </div>
                <button type="button" onClick={reload} className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-amber-700 px-3 py-1 font-semibold hover:bg-amber-100 dark:border-amber-300 dark:hover:bg-amber-900">
                  <RefreshCw className="size-3.5" aria-hidden="true" /> {t("Retry")}
                </button>
              </div>
            )}

            {data && current && (
              <>
                <time dateTime={data.last_checked_sl} className="block text-right text-xs tabular-nums text-slate-600 dark:text-slate-400">
                  {t("Verified {timestamp}", { timestamp: formatColomboTimestamp(data.last_checked_sl, locale) })}
                </time>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                  {lankaIocRateCards(current, previous).map((product) => (
                    <RateCard key={product.code} product={product} showPreviousPrice />
                  ))}
                </div>
                <LankaIocComparison cpc={cpc} revision={current} />
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
