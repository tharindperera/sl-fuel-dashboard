import { useCallback, useEffect, useRef, useState } from "react";
import {
  fetchAggregatedArchives,
  fetchArchiveBundle,
  fetchBrentIntraday,
  fetchCurrentRates,
  fetchGlobalOilBundle,
  fetchLankaIocPrices,
  fetchPipelineStatus,
  fetchTrendsKpis,
} from "../utils/dataLoader";

// App keeps these hooks mounted so data and pending requests survive route changes.
function usePageData<T>(enabled: boolean, fetchData: () => Promise<T>, fallbackError: string) {
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: Error | null }>({
    data: null,
    loading: false,
    error: null,
  });
  const pending = useRef<Promise<void> | null>(null);

  const reload = useCallback(() => {
    if (pending.current) return pending.current;

    setState((previous) => ({ ...previous, loading: true, error: null }));
    pending.current = fetchData().then(
      (data) => setState({ data, loading: false, error: null }),
      (error: unknown) => setState((previous) => ({
        ...previous,
        loading: false,
        error: error instanceof Error ? error : new Error(fallbackError),
      }))
    ).finally(() => {
      pending.current = null;
    });
    return pending.current;
  }, [fetchData, fallbackError]);

  useEffect(() => {
    if (enabled && state.data === null) void reload();
  }, [enabled, reload, state.data]);

  return {
    ...state,
    loading: state.loading || (enabled && state.data === null && state.error === null),
    reload,
  };
}

export function useCurrentRates(enabled: boolean) {
  return usePageData(enabled, fetchCurrentRates, "Unable to load current fuel rates.");
}

export function useLankaIocPrices(enabled: boolean) {
  return usePageData(enabled, fetchLankaIocPrices, "Unable to load Lanka IOC prices.");
}

export function usePipelineStatus(enabled: boolean) {
  return usePageData(enabled, fetchPipelineStatus, "Unable to load pipeline status.");
}

export function useArchiveData(enabled: boolean) {
  const archive = usePageData(enabled, fetchArchiveBundle, "Unable to load historical price archive.");
  const aggregates = usePageData(enabled, fetchAggregatedArchives, "Unable to load aggregated prices.");

  return {
    meta: archive.data?.meta ?? null,
    rows: archive.data?.rows ?? [],
    monthly: aggregates.data?.monthly ?? null,
    annual: aggregates.data?.annual ?? null,
    loading: archive.loading,
    error: archive.error,
    aggregatesError: aggregates.error,
    reloadAggregates: aggregates.reload,
    reload: () => {
      if (!aggregates.data) void aggregates.reload();
      return archive.reload();
    },
  };
}

export function useTrendsKpis(enabled: boolean) {
  return usePageData(enabled, fetchTrendsKpis, "Unable to load trends & KPI analytics.");
}

export function useGlobalOilData(enabled: boolean) {
  const globalOil = usePageData(enabled, fetchGlobalOilBundle, "Unable to load global crude oil benchmarks.");
  const intraday = usePageData(enabled, fetchBrentIntraday, "Unable to load intraday oil prices.");

  return {
    kpis: globalOil.data?.kpis ?? null,
    history: globalOil.data?.history ?? null,
    intraday: intraday.data,
    loading: globalOil.loading,
    error: globalOil.error,
    intradayError: intraday.error,
    reloadIntraday: intraday.reload,
    reload: () => {
      if (!intraday.data) void intraday.reload();
      return globalOil.reload();
    },
  };
}
