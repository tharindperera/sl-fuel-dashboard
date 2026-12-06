import { useLanguage } from "../../i18n/locale";
import { useId, useLayoutEffect, useRef, type KeyboardEvent } from "react";
import { Clock, Database, ShieldCheck, X } from "lucide-react";
import type { PipelineStatusData } from "../../types/fuel";
import { LANKA_IOC_SOURCE } from "../../types/lankaIoc";
import { formatColomboTimestamp } from "../../utils/formatters";
import { OptionalDataIssue } from "./OptionalDataIssue";

interface ModalShellProps {
  returnFocusTo: HTMLButtonElement | null;
  onClose: () => void;
  title: string;
  eyebrow: string;
  children: React.ReactNode;
}

function ModalShell({ returnFocusTo, onClose, title, eyebrow, children }: ModalShellProps) {
  const { t } = useLanguage();
  const headingId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || !returnFocusTo) return;

    dialog.showModal();
    closeButtonRef.current?.focus();
    return () => {
      dialog.close();
      if (returnFocusTo.isConnected) returnFocusTo.focus({ preventScroll: true });
    };
  }, [returnFocusTo]);

  const wrapTabFocus = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (event.key !== "Tab" || event.altKey || event.ctrlKey || event.metaKey) return;

    const tabbable = Array.from(event.currentTarget.querySelectorAll<HTMLElement>(
      "a[href], button, input, select, textarea, [tabindex]"
    )).filter((element) => element.tabIndex >= 0 && !element.matches(":disabled") && element.getClientRects().length);
    const first = tabbable[0];
    const last = tabbable[tabbable.length - 1];
    const boundary = event.shiftKey ? first : last;
    if (boundary !== document.activeElement) return;

    event.preventDefault();
    (event.shiftKey ? last : first)?.focus();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={headingId}
      className="fixed inset-0 m-auto max-h-[calc(100dvh_-_2rem)] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-xs dark:border-slate-700 dark:bg-slate-900"
      onKeyDown={wrapTabFocus}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const { left, top, right, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
          onClose();
        }
      }}
    >
      <div className="h-1 w-full bg-brand-primary" />
      <div className="flex items-start justify-between border-b border-gray-200 px-6 py-4 dark:border-slate-800">
        <div>
          <p className="font-heading text-[11px] font-bold uppercase tracking-wider text-brand-primary dark:text-sky-400">
            {eyebrow}
          </p>
          <h2
            id={headingId}
            className="mt-1 font-heading text-xl font-bold text-slate-900 dark:text-white"
          >
            {title}
          </h2>
        </div>
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label={t("Close About dialog")}
          className="cursor-pointer rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary dark:hover:bg-slate-800 dark:hover:text-slate-200 dark:focus-visible:ring-sky-400"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
      <div className="px-6 py-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
        {children}
      </div>
    </dialog>
  );
}

export function AboutPortalModal({
  returnFocusTo,
  onClose,
  pipelineStatus,
  pipelineError,
  onRetryPipeline,
}: {
  returnFocusTo: HTMLButtonElement | null;
  onClose: () => void;
  pipelineStatus: PipelineStatusData | null;
  pipelineError: Error | null;
  onRetryPipeline: () => void;
}) {
  const { t, locale } = useLanguage();
  return (
    <ModalShell returnFocusTo={returnFocusTo} onClose={onClose} eyebrow={t("DATA GOVERNANCE")} title={t("About CeylonOctane Analytics")}>
      <div className="space-y-4">
        <p>
          {t("CeylonOctane Analytics tracks published CPC and Lanka IOC fuel prices in Sri Lanka, along with global oil benchmarks.")}
        </p>

        <div className="space-y-2.5 rounded-lg border border-gray-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
          <div className="flex items-start gap-2.5">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary dark:text-sky-400" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white">
                {t("Automated Daily Sync")}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {t("GitHub Actions collects CEYPETCO prices daily at 11:50 PM Sri Lanka Time (UTC+05:30), applies new revisions, carries forward unchanged prices, and republishes the data files.")}
              </p>
            </div>
          </div>
          <div className="flex items-start gap-2.5">
            <Database className="mt-0.5 h-4 w-4 shrink-0 text-brand-primary dark:text-sky-400" />
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white">
                {t("Historical Coverage")}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                {t("Tracks all 9 fuel grades (White Oil & Black Oil) dating back to March 1990.")}
                {pipelineStatus && ` (${t("{count} verified revisions", { count: pipelineStatus.total_csv_rows })})`}
              </p>
            </div>
          </div>
          {pipelineStatus && (
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-900 dark:text-white">
                  {t("Last Pipeline Check")}
                </p>
                <p className="tabular-nums text-xs text-slate-600 dark:text-slate-300">
                  {formatColomboTimestamp(pipelineStatus.last_run_sl, locale)}
                </p>
              </div>
            </div>
          )}
        </div>

        <OptionalDataIssue error={pipelineError} onRetry={onRetryPipeline} />

        <div className="rounded-lg border border-gray-200 bg-white p-3.5 text-xs text-slate-500 space-y-1.5 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
          <p className="font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
            {t("Data & Open-Source Attributions")}
          </p>
          <p>
            • <a href="https://ceypetco.gov.lk/marketing-sales/" target="_blank" rel="noreferrer" className="font-semibold text-brand-primary hover:underline dark:text-sky-400">
              {t("Official CPC prices")}
            </a>
          </p>
          <p>
            • <a href={LANKA_IOC_SOURCE} target="_blank" rel="noreferrer" className="font-semibold text-brand-primary hover:underline dark:text-sky-400">
              {t("Official Lanka IOC prices")}
            </a>
          </p>
          <p>
            • {t("Global energy series:")}{" "}
            {t("U.S. Energy Information Administration (EIA) via FRED, Federal Reserve Bank of St. Louis")}{" "}
            {t("(public domain).")}
          </p>
          <p>
            • {t("Interactive chart powered by")}{" "}
            <a
              href="https://www.tradingview.com/"
              target="_blank"
              rel="noreferrer"
              className="font-semibold text-brand-primary hover:underline dark:text-sky-400"
            >
              TradingView Lightweight Charts™
            </a>{" "}
            (Apache License 2.0).
          </p>
        </div>
      </div>
    </ModalShell>
  );
}
