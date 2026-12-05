/**
 * Formatting helpers with Sri Lanka (Asia/Colombo) timezone awareness and
 * historical CSV edge-case support.
 */

export function formatLkr(value: number, decimals = 2): string {
  return value.toLocaleString("en-LK", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatDeltaRs(delta: number, currency = "Rs", unchanged = "No change"): string {
  const abs = Math.abs(delta);
  const formatted = Number.isInteger(abs)
    ? abs.toLocaleString("en-LK")
    : abs.toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  if (delta > 0) return `+${currency} ${formatted}`;
  if (delta < 0) return `-${currency} ${formatted}`;
  return unchanged;
}

export function formatIsoToDisplayDate(isoDate: string): string {
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return isoDate;
  return `${match[3]}-${match[2]}-${match[1]}`;
}

const colomboDateOptions: Intl.DateTimeFormatOptions = {
  timeZone: "Asia/Colombo",
  day: "2-digit",
  month: "short",
  year: "numeric",
};

const SINHALA_CALENDAR_MONTHS = [
  "ජනවාරි", "පෙබරවාරි", "මාර්තු", "අප්‍රේල්", "මැයි", "ජූනි",
  "ජූලි", "අගෝස්තු", "සැප්තැම්බර්", "ඔක්තෝබර්", "නොවැම්බර්", "දෙසැම්බර්",
];

export function createCalendarDateFormatter(locale: string, options: Intl.DateTimeFormatOptions) {
  const formatter = new Intl.DateTimeFormat(locale, options);
  if (!locale.startsWith("si") || !options.month) return formatter.format;

  const monthNumber = new Intl.DateTimeFormat("en-GB", { month: "numeric", timeZone: options.timeZone });
  return (date: Date) => {
    const month = SINHALA_CALENDAR_MONTHS[Number(monthNumber.format(date)) - 1];
    return formatter.formatToParts(date).map((part) => part.type === "month" ? month : part.value).join("");
  };
}

const colomboDateFormat = createCalendarDateFormatter("en-GB", colomboDateOptions);

export function formatColomboDate(isoDate: string, locale = "en-GB"): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  const format = locale === "en-GB" ? colomboDateFormat : createCalendarDateFormatter(locale, colomboDateOptions);
  return format(parsed);
}

export function formatColomboTimestamp(isoTimestamp: string, locale = "en-GB"): string {
  const parsed = new Date(isoTimestamp);
  if (Number.isNaN(parsed.getTime())) return isoTimestamp;

  const timePart = new Intl.DateTimeFormat(locale, {
    timeZone: "Asia/Colombo",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(parsed);

  return `${formatColomboDate(isoTimestamp, locale)} · ${timePart} SLST`;
}

export function parseCsvDateInfo(dateLabel: string): { isoDate: string; year: number } {
  const match = dateLabel.trim().match(/^(\d{2})\.(\d{2})\.(\d{4})/);
  if (!match) {
    return { isoDate: dateLabel, year: 0 };
  }
  const [, day, month, yearStr] = match;
  return {
    isoDate: `${yearStr}-${month}-${day}`,
    year: Number.parseInt(yearStr, 10),
  };
}

export function parseHistoricalCell(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const direct = Number(trimmed);
  if (Number.isFinite(direct)) return direct;
  // Handle historical archive typo like "53.9.00" -> 53.9
  const parts = trimmed.split(".");
  if (parts.length === 3 && parts.every((p) => /^\d+$/.test(p))) {
    const recovered = Number(`${parts[0]}.${parts[1]}${parts[2]}`);
    if (Number.isFinite(recovered)) return recovered;
  }
  return null;
}

export function formatArchiveCell(raw: string, numeric: number | null): string {
  if (!raw.trim()) return "—";
  if (numeric === null) return raw.trim();
  if (Number.isInteger(numeric)) return String(numeric);
  // Show clean decimals without artifacts (e.g. 9.85, 12.5, 53.9)
  return String(Number(numeric.toFixed(2)));
}

export function matchesDateQuery(dateLabel: string, isoDate: string, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  const normalizedLabel = dateLabel.toLowerCase();
  const dashDate = normalizedLabel.replace(/\./g, "-");
  return (
    normalizedLabel.includes(q) ||
    dashDate.includes(q) ||
    isoDate.toLowerCase().includes(q)
  );
}
