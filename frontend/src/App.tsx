import { useEffect, useState } from "react";
import { Footer } from "./components/layout/Footer";
import { AboutPortalModal } from "./components/layout/InfoModals";
import { Navbar } from "./components/layout/Navbar";
import {
  useArchiveData,
  useCurrentRates,
  useGlobalOilData,
  useLankaIocPrices,
  usePipelineStatus,
  useTrendsKpis,
} from "./hooks/useFuelData";
import { useTheme } from "./hooks/useTheme";
import { LanguageContext } from "./i18n/locale";
import { getStrings } from "./i18n/strings";
import { AnalysisPage } from "./pages/AnalysisPage";
import { ArchivePage } from "./pages/ArchivePage";
import { GlobalOilPage } from "./pages/GlobalOilPage";
import { HomePage } from "./pages/HomePage";
import { TrendsPage } from "./pages/TrendsPage";
import type { LanguageCode, RoutePage } from "./types/fuel";

function parseHashRoute(): RoutePage {
  if (typeof window === "undefined") return "home";
  const clean = window.location.hash.replace(/^#\/?/, "").toLowerCase();
  if (clean === "archive" || clean === "historical-archive") return "archive";
  if (clean === "trends") return "trends";
  if (clean === "analysis") return "analysis";
  if (
    clean === "global-oil" ||
    clean === "global-crude-oil" ||
    clean === "global-crude-oil-price"
  ) {
    return "global-oil";
  }
  return "home";
}

export function App() {
  const [activePage, setActivePage] = useState<RoutePage>(parseHashRoute);
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [aboutTrigger, setAboutTrigger] = useState<HTMLButtonElement | null>(null);
  const [lankaIocOpen, setLankaIocOpen] = useState(false);

  const { theme, toggleTheme } = useTheme();
  const strings = getStrings(language);

  const currentRatesState = useCurrentRates(activePage === "home");
  const lankaIoc = useLankaIocPrices(activePage === "home" && lankaIocOpen && currentRatesState.data !== null);
  const pipelineStatus = usePipelineStatus(activePage === "home" || aboutTrigger !== null);
  const archiveState = useArchiveData(activePage === "archive");
  const trendsState = useTrendsKpis(activePage === "trends" || activePage === "analysis");
  const globalOilState = useGlobalOilData(activePage === "global-oil");

  useEffect(() => {
    const onHashChange = () => setActivePage(parseHashRoute());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const handleNavigate = (page: RoutePage) => {
    setActivePage(page);
    const nextHash = page === "home" ? "#/" : `#/${page}`;
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const content = (
    <div className="flex min-h-screen flex-col justify-between">
      <Navbar
        activePage={activePage}
        onNavigate={handleNavigate}
        language={language}
        onLanguageChange={setLanguage}
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenAbout={setAboutTrigger}
        strings={strings}
      />

      <main className="mx-auto w-full max-w-7xl flex-grow px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
        {activePage === "home" && (
          <HomePage
            data={currentRatesState.data}
            loading={currentRatesState.loading}
            error={currentRatesState.error}
            onRetry={currentRatesState.reload}
            strings={strings}
            lankaIoc={{ ...lankaIoc, open: lankaIocOpen, onToggle: () => setLankaIocOpen((open) => !open) }}
          />
        )}

        {activePage === "archive" && (
          <ArchivePage
            meta={archiveState.meta}
            rows={archiveState.rows}
            monthly={archiveState.monthly}
            annual={archiveState.annual}
            loading={archiveState.loading}
            error={archiveState.error}
            onRetry={archiveState.reload}
            aggregatesError={archiveState.aggregatesError}
            onRetryAggregates={archiveState.reloadAggregates}
            strings={strings}
          />
        )}

        {activePage === "trends" && (
          <TrendsPage
            data={trendsState.data}
            loading={trendsState.loading}
            error={trendsState.error}
            onRetry={trendsState.reload}
          />
        )}

        {activePage === "analysis" && (
          <AnalysisPage
            data={trendsState.data}
            loading={trendsState.loading}
            error={trendsState.error}
            onRetry={trendsState.reload}
          />
        )}

        {activePage === "global-oil" && (
          <GlobalOilPage
            kpis={globalOilState.kpis}
            history={globalOilState.history}
            intraday={globalOilState.intraday}
            loading={globalOilState.loading}
            error={globalOilState.error}
            onRetry={globalOilState.reload}
            intradayError={globalOilState.intradayError}
            onRetryIntraday={globalOilState.reloadIntraday}
            theme={theme}
          />
        )}
      </main>

      <Footer onOpenAbout={setAboutTrigger} strings={strings} />

      <AboutPortalModal
        returnFocusTo={aboutTrigger}
        onClose={() => setAboutTrigger(null)}
        pipelineStatus={pipelineStatus.data}
        pipelineError={pipelineStatus.error}
        onRetryPipeline={pipelineStatus.reload}
      />
    </div>
  );

  return (
    <LanguageContext.Provider value={language}>{content}</LanguageContext.Provider>
  );
}

export default App;
