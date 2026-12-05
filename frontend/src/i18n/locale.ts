import { createContext, useContext } from "react";
import type { LanguageCode } from "../types/fuel";
import { createCalendarDateFormatter } from "../utils/formatters";
import { messages } from "./messages";

type Message = keyof typeof messages;
type Values = Record<string, number | string>;

export const LanguageContext = createContext<LanguageCode>("en");

function createLocale(language: LanguageCode, locale: string) {
  const formatMonth = createCalendarDateFormatter(locale, { month: "short", year: "numeric", timeZone: "UTC" });
  const numberFormat = new Intl.NumberFormat(locale);

  const t = (message: Message, values?: Values): string => {
    const template = language === "en" ? message : messages[message][language === "si" ? 0 : 1];
    return values ? template.replace(/\{(\w+)\}/g, (placeholder, key: string) =>
      Object.hasOwn(values, key) ? String(values[key]) : placeholder
    ) : template;
  };

  return {
    language,
    locale,
    t,
    label: (value: string) => Object.hasOwn(messages, value) ? t(value as Message) : value,
    month: (key: string) => formatMonth(new Date(`${key}-01T00:00:00Z`)),
    number: (value: number) => numberFormat.format(value),
  };
}

const locales = {
  en: createLocale("en", "en-GB"),
  si: createLocale("si", "si-LK"),
  ta: createLocale("ta", "ta-LK"),
};

export function useLanguage() {
  return locales[useContext(LanguageContext)];
}
