import { useLanguage } from "../../i18n/locale";
import { ArrowDownRight, ArrowUpRight, Clock, Minus } from "lucide-react";
import type { CurrentRateProduct } from "../../types/fuel";
import { formatColomboDate, formatDeltaRs, formatIsoToDisplayDate, formatLkr } from "../../utils/formatters";

type RateCardProduct = Pick<CurrentRateProduct, "display_order" | "full_name" | "price_lkr" | "unit" | "effective_from_date"> & {
  category: string;
  effective_from_time: string | null;
} & (
  Pick<CurrentRateProduct, "previous_price_lkr" | "delta_lkr" | "delta_pct" | "change_direction"> |
  { previous_price_lkr: null; delta_lkr: null; delta_pct: null; change_direction: null }
);

interface RateCardProps {
  product: RateCardProduct;
  localizeDate?: boolean;
}

export function RateCard({ product, localizeDate = false }: RateCardProps) {
  const { t, label, locale } = useLanguage();
  const indexLabel = String(product.display_order).padStart(2, "0");
  const displayDate = localizeDate ? formatColomboDate(product.effective_from_date, locale)
    : formatIsoToDisplayDate(product.effective_from_date);
  const changeLabel = product.change_direction === "up" ? t("Increase") : t("Decrease");
  const hasChanged = product.change_direction === "up" || product.change_direction === "down";

  const deltaStyle =
    product.change_direction === "up"
      ? "bg-red-50 text-red-700 border-red-200/80 dark:bg-red-950/50 dark:text-red-300 dark:border-red-900/60"
      : product.change_direction === "down"
      ? "bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-900/60"
      : "bg-slate-100 text-slate-600 border-slate-200/80 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700";

  return (
    <article className="brand-top-border flex min-w-0 flex-col justify-between border border-gray-200 bg-white p-4 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md sm:p-6 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-slate-700">
      <div>
        <div className="flex items-start justify-between gap-2 text-xs font-bold">
          <span className="min-w-0 wrap-anywhere uppercase tracking-wider text-brand-primary dark:text-sky-400">
            {label(product.category)}
          </span>
          <span className="tabular-nums font-mono text-slate-400 dark:text-slate-500">
            {indexLabel}
          </span>
        </div>

        <h3 className="mt-4 font-heading text-xl font-bold leading-snug text-slate-900 dark:text-white">
          {label(product.full_name)}
        </h3>
      </div>

      <div className="mt-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-gray-100 pb-4 dark:border-slate-800">
          <div className="flex min-w-0 max-w-full flex-wrap items-baseline gap-x-1.5 gap-y-1">
            <span className="inline-flex shrink-0 items-baseline gap-1.5 whitespace-nowrap">
              <span className="text-sm font-bold text-slate-800 dark:text-slate-200">{t("Rs")}</span>
              <span className="tabular-nums font-heading text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
                {formatLkr(product.price_lkr)}
              </span>
            </span>
            <span className="ml-0.5 min-w-0 wrap-anywhere text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              {label(product.unit)}
            </span>
          </div>

          {product.delta_lkr !== null && (
            <span
              className={`tabular-nums inline-flex max-w-full items-center gap-1 rounded border px-2 py-0.5 text-[11px] font-semibold ${deltaStyle}`}
            >
              {product.change_direction === "up" && <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />}
              {product.change_direction === "down" && <ArrowDownRight className="h-3 w-3 shrink-0" aria-hidden="true" />}
              {product.change_direction === "unchanged" && <Minus className="h-3 w-3 shrink-0" aria-hidden="true" />}
              <span className="wrap-anywhere">
                {hasChanged ? `${changeLabel} ${formatDeltaRs(product.delta_lkr, t("Rs"))}` : t("No change")}
              </span>
            </span>
          )}
        </div>

        {hasChanged && (
          <p className="tabular-nums mt-3 text-xs text-slate-600 dark:text-slate-400">
            {t("Previous revision: Rs {price} ({change}%)", {
              price: formatLkr(product.previous_price_lkr),
              change: `${product.delta_pct > 0 ? "+" : ""}${product.delta_pct}`,
            })}
          </p>
        )}

        <div className="mt-3 flex items-start text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          <Clock
            className="mt-0.5 mr-1.5 size-3.5 shrink-0 text-brand-primary dark:text-sky-400"
            aria-hidden="true"
          />
          <time className="tabular-nums min-w-0 wrap-anywhere" dateTime={product.effective_from_time ? `${product.effective_from_date}T${product.effective_from_time}+05:30` : product.effective_from_date}>
            {product.effective_from_time
              ? t("Effective from {date} at {time}", { date: displayDate, time: product.effective_from_time })
              : t("Effective from {date}", { date: displayDate })}
          </time>
        </div>
      </div>
    </article>
  );
}
