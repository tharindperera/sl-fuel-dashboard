import { useLanguage } from "../../i18n/locale";
import { useRef, useState } from "react";
import { ArrowRight, ChevronDown, Menu, Moon, Sun, X } from "lucide-react";
import type { UiStrings } from "../../i18n/strings";
import type { LanguageCode, RoutePage } from "../../types/fuel";
import type { ThemeMode } from "../../hooks/useTheme";

interface NavbarProps {
  activePage: RoutePage;
  onNavigate: (page: RoutePage) => void;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenAbout: (trigger: HTMLButtonElement) => void;
  strings: UiStrings;
}

export function Navbar({
  activePage,
  onNavigate,
  language,
  onLanguageChange,
  theme,
  onToggleTheme,
  onOpenAbout,
  strings,
}: NavbarProps) {
  const { t } = useLanguage();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuButton = useRef<HTMLButtonElement>(null);

  const navItems: { id: RoutePage; label: string }[] = [
    { id: "home", label: strings.nav.home },
    { id: "archive", label: strings.nav.archive },
    { id: "trends", label: strings.nav.trends },
    { id: "analysis", label: strings.nav.analysis },
    { id: "global-oil", label: strings.nav.globalOil },
  ];

  const handleSelectPage = (page: RoutePage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 border-b border-gray-200 bg-white/95 backdrop-blur-sm transition-colors duration-200 dark:border-slate-800 dark:bg-slate-900/95">
      <div className="mx-auto flex min-h-16 max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:min-h-20 sm:px-6 lg:px-8">
        {/* Brand Mark */}
        <button
          type="button"
          onClick={() => handleSelectPage("home")}
          className="flex min-w-0 cursor-pointer items-center gap-2 rounded-md py-1 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary sm:gap-3 xl:shrink-0"
        >
          <div className="flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-sky-200/80 bg-white shadow-sm ring-2 ring-sky-50 sm:size-10 dark:border-slate-700 dark:bg-slate-100 dark:ring-sky-950/60">
            <img
              src="./logo.png"
              alt="CeylonOctane Analytics logo"
              className="h-9 w-9 object-contain object-bottom"
            />
          </div>
          <div className="flex min-w-0 flex-col">
            <span lang="en" className="font-heading text-sm font-bold leading-tight tracking-tight text-slate-900 min-[360px]:text-base sm:text-xl xl:whitespace-nowrap dark:text-white">
              CeylonOctane Analytics
            </span>
            <span className="mt-0.5 text-[10px] font-semibold uppercase leading-snug tracking-wider text-slate-500 max-[359px]:hidden sm:text-[11px] dark:text-slate-400">
              {strings.nav.portalSubtitle}
            </span>
          </div>
        </button>

        {/* Center Navigation Links (Desktop) */}
        <nav aria-label={t("Primary navigation")} className="hidden min-w-0 flex-1 items-stretch justify-center gap-1 xl:flex 2xl:gap-2">
          {navItems.map((item) => {
            const isActive = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectPage(item.id)}
                aria-current={isActive ? "page" : undefined}
                className={`relative min-w-min cursor-pointer rounded-sm px-1.5 py-2 text-center text-xs font-semibold leading-snug wrap-normal tracking-wide transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                  isActive
                    ? "text-brand-primary font-bold dark:text-sky-400"
                    : "text-slate-700 hover:text-brand-primary dark:text-slate-300 dark:hover:text-sky-400"
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[1px] h-0.5 rounded-full bg-brand-primary dark:bg-sky-400"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          {/* Language Selector */}
          <div className="relative hidden md:block">
            <select
              aria-label={t("Select Language")}
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className="h-8 w-27 cursor-pointer appearance-none rounded border border-gray-300 bg-white pr-7 pl-2.5 text-xs font-semibold text-slate-700 transition-colors hover:border-gray-400 focus:border-brand-primary focus:outline-none focus:ring-2 focus:ring-brand-primary/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-600"
            >
              <option value="en" lang="en">English</option>
              <option value="si" lang="si">සිංහල</option>
              <option value="ta" lang="ta">தமிழ்</option>
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 dark:text-slate-400"
              aria-hidden="true"
            />
          </div>

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={t(theme === "dark" ? "Switch to light mode" : "Switch to dark mode")}
            title={t(theme === "dark" ? "Switch to light mode" : "Switch to dark mode")}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded border border-gray-300 bg-white text-slate-600 shadow-xs transition-colors duration-150 hover:border-gray-400 hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-slate-600 dark:hover:bg-slate-700 dark:hover:text-white"
          >
            {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          {/* About the Portal CTA */}
          <button
            type="button"
            onClick={(event) => onOpenAbout(event.currentTarget)}
            className="hidden h-8 shrink-0 cursor-pointer items-center gap-2 rounded bg-brand-primary px-3 text-xs font-bold whitespace-nowrap uppercase leading-snug tracking-wider text-white shadow-sm transition-colors duration-150 hover:bg-brand-primary-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2 md:inline-flex dark:focus-visible:ring-offset-slate-900"
          >
            <span>{strings.nav.aboutPortal}</span>
            <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
          </button>

          {/* Mobile Drawer Trigger */}
          <button
            ref={mobileMenuButton}
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-label={t(mobileMenuOpen ? "Close navigation menu" : "Open navigation menu")}
            aria-expanded={mobileMenuOpen}
            className="inline-flex xl:hidden h-8 w-8 cursor-pointer items-center justify-center rounded border border-gray-300 bg-white text-slate-700 transition-colors hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="max-h-[calc(100dvh-5rem)] overflow-y-auto border-t border-gray-200 bg-white px-4 py-4 xl:hidden dark:border-slate-800 dark:bg-slate-900">
          <nav aria-label={t("Mobile navigation")} className="flex flex-col space-y-1">
            {navItems.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPage(item.id)}
                  className={`flex items-center justify-between gap-2 rounded-md px-3 py-2.5 text-left text-xs font-bold tracking-wider uppercase transition-colors ${
                    isActive
                      ? "bg-sky-50 text-brand-primary dark:bg-sky-950/50 dark:text-sky-400"
                      : "text-slate-700 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="size-1.5 shrink-0 rounded-full bg-brand-primary dark:bg-sky-400" />}
                </button>
              );
            })}
          </nav>

          <div className="mt-4 flex flex-wrap items-stretch gap-3 border-t border-gray-100 pt-4 md:hidden dark:border-slate-800">
            <select
              aria-label={t("Select Language")}
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className="min-w-24 flex-1 rounded border border-gray-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="en" lang="en">English</option>
              <option value="si" lang="si">සිංහල</option>
              <option value="ta" lang="ta">தமிழ்</option>
            </select>
            <button
              type="button"
              onClick={(event) => {
                setMobileMenuOpen(false);
                onOpenAbout(mobileMenuButton.current ?? event.currentTarget);
              }}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded bg-brand-primary px-2 py-2 text-xs font-bold whitespace-nowrap uppercase leading-snug tracking-wider text-white hover:bg-brand-primary-hover"
            >
              <span>{strings.nav.aboutPortal}</span>
              <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
