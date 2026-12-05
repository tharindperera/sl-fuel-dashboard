import { useLanguage } from "../../i18n/locale";
import { InvalidDashboardDataError } from "../../utils/dataValidation";

interface OptionalDataIssueProps {
  error: Error | null;
  onRetry: () => void;
}

export function OptionalDataIssue({ error, onRetry }: OptionalDataIssueProps) {
  const { dataError, t } = useLanguage();
  if (!(error instanceof InvalidDashboardDataError)) return null;

  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
      <p className="min-w-0 break-words">{dataError(error, "")}</p>
      <button
        type="button"
        onClick={onRetry}
        className="cursor-pointer rounded border border-amber-700 px-3 py-1 font-semibold hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 dark:border-amber-300 dark:hover:bg-amber-900"
      >
        {t("Retry")}
      </button>
    </div>
  );
}
