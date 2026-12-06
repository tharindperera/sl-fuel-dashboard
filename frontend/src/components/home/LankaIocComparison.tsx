import { ArrowLeftRight } from "lucide-react";
import { useLanguage } from "../../i18n/locale";
import type { CurrentRatesData } from "../../types/fuel";
import type { LankaIocRevision } from "../../types/lankaIoc";
import { formatColomboDate, formatLkr } from "../../utils/formatters";
import { compareLankaIocPrices } from "../../utils/lankaIocPrices";

interface LankaIocComparisonProps {
  cpc: CurrentRatesData;
  revision: LankaIocRevision;
}

export function LankaIocComparison({ cpc, revision }: LankaIocComparisonProps) {
  const { t, locale, number } = useLanguage();
  const rows = compareLankaIocPrices(cpc.categories["White Oil"], revision);
  const cpcLower = rows.filter(({ difference }) => difference < 0).length;
  const iocLower = rows.filter(({ difference }) => difference > 0).length;
  const tied = rows.length - cpcLower - iocLower;
  const largestGap = rows.reduce<(typeof rows)[number] | undefined>((largest, row) =>
    !largest || Math.abs(row.difference) > Math.abs(largest.difference) ? row : largest, undefined);
  const percent = new Intl.NumberFormat(locale, { maximumFractionDigits: 2 });
  const money = (value: number) => `${t("Rs")} ${formatLkr(Math.abs(value), Number.isInteger(value) ? 0 : 2)}`;
  const stats = [
    { label: t("CPC cheaper"), count: cpcLower, style: "text-emerald-700 dark:text-emerald-300" },
    { label: t("Same price"), count: tied, style: "text-slate-700 dark:text-slate-200" },
    { label: t("Lanka IOC cheaper"), count: iocLower, style: "text-amber-700 dark:text-amber-300" },
  ];

  return (
    <section aria-labelledby="lanka-ioc-comparison-title" className="overflow-hidden rounded-lg border border-gray-200 dark:border-slate-800">
      <div className="space-y-4 bg-slate-50 p-4 sm:p-6 dark:bg-slate-800/35">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-sky-100 text-brand-primary dark:bg-sky-950/60 dark:text-sky-400">
            <ArrowLeftRight className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h3 id="lanka-ioc-comparison-title" className="font-heading text-xl font-bold text-slate-900 dark:text-white">
              {t("CPC vs Lanka IOC")}
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              {t("Compare published prices for matching octane ratings and diesel grades.")}
            </p>
          </div>
        </div>

        {rows.length > 0 && (
          <>
            <dl className="grid grid-cols-3 gap-2 sm:gap-3">
              {stats.map(({ label, count, style }) => (
                <div key={label} className="flex min-w-0 flex-col gap-1 rounded border border-gray-200 bg-white px-2 py-2 sm:flex-row sm:items-center sm:gap-2.5 sm:px-3.5 dark:border-slate-700 dark:bg-slate-900">
                  <dt className="text-xs font-semibold text-slate-600 dark:text-slate-300">{label}</dt>
                  <dd className={`font-heading text-xl font-bold tabular-nums sm:order-first ${style}`}>{number(count)}</dd>
                </div>
              ))}
            </dl>
            <p className="rounded-md border border-sky-200 bg-sky-50 px-3 py-2.5 text-sm font-medium leading-relaxed text-sky-950 dark:border-sky-900/80 dark:bg-sky-950/35 dark:text-sky-100">
              {largestGap?.difference ? t("{grade} has the largest gap. {supplier} costs {perLitre} less per litre.", {
                grade: t(largestGap.label),
                supplier: largestGap.difference < 0 ? "CPC" : "Lanka IOC",
                perLitre: money(largestGap.difference),
              }) : t("The published prices match across all compared grades.")}
            </p>
          </>
        )}
      </div>

      {rows.length ? (
        <div className="overflow-x-auto border-y border-gray-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-primary dark:border-slate-800" tabIndex={0} role="region" aria-labelledby="lanka-ioc-comparison-title">
          <table className="w-full min-w-[28rem] border-collapse text-left text-sm tabular-nums">
            <caption className="sr-only">{t("Published fuel prices in Sri Lankan rupees per litre")}</caption>
            <thead className="bg-slate-100 text-xs text-slate-600 dark:bg-slate-950/60 dark:text-slate-300">
              <tr>
                {[t("Fuel grade"), t("CPC (Rs/L)"), t("Lanka IOC (Rs/L)"), t("CPC price difference")].map((heading) => (
                  <th key={heading} scope="col" className="px-4 py-3 font-bold sm:px-5">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
              {rows.map(({ code, label, cpc: cpcPrice, ioc, difference, differencePct }) => (
                <tr key={code} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/45">
                  <th scope="row" className="whitespace-nowrap px-4 py-3 font-semibold text-slate-900 sm:px-5 dark:text-slate-100">{t(label)}</th>
                  {[cpcPrice, ioc].map(({ price_lkr, effective_from_date }, index) => (
                    <td key={index} className="whitespace-nowrap px-4 py-3 sm:px-5">
                      <span className="block font-semibold text-slate-900 dark:text-white">{formatLkr(price_lkr)}</span>
                      <time className="text-xs text-slate-600 dark:text-slate-400" dateTime={effective_from_date}>{formatColomboDate(effective_from_date, locale)}</time>
                    </td>
                  ))}
                  <td className="whitespace-nowrap px-4 py-3 sm:px-5">
                    <span className={`font-semibold ${difference < 0 ? "text-emerald-700 dark:text-emerald-300" : difference > 0 ? "text-amber-700 dark:text-amber-300" : "text-slate-600 dark:text-slate-300"}`}>
                      {difference ? t(difference < 0 ? "{amount} lower ({percent}%)" : "{amount} higher ({percent}%)", {
                        amount: money(difference), percent: percent.format(Math.abs(differencePct)),
                      }) : t("Same price")}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="border-y border-gray-200 p-4 text-sm text-slate-600 sm:px-6 dark:border-slate-800 dark:text-slate-400">
          {t("No comparable grades are available in both price lists.")}
        </p>
      )}

      <div className="space-y-2 px-4 py-4 text-xs leading-relaxed text-slate-600 sm:px-6 dark:text-slate-400">
        <p>{t("Dates under each price show when it took effect. Percent differences use Lanka IOC as the baseline.")}</p>
        <p>{t("Grades are paired by their published labels. Specifications may differ. Specialty fuels, kerosene and furnace oils are outside this comparison.")}</p>
      </div>
    </section>
  );
}
