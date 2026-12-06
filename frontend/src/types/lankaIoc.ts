export const LANKA_IOC_SOURCE = "https://www.lankaioc.com/our-product/";

export const LANKA_IOC_GRADES = {
  petrol_92: { name: "Lanka Petrol 92", category: "Petrol", cpcCode: "LP 92", comparisonLabel: "Petrol 92" },
  petrol_95: { name: "95 Octane", category: "Petrol", cpcCode: "LP 95", comparisonLabel: "Petrol 95" },
  xtra_premium_euro_3: { name: "Xtra Premium Euro 3", category: "Petrol" },
  super_diesel: { name: "Lanka Super Diesel", category: "Diesel", cpcCode: "LSD", comparisonLabel: "Super Diesel" },
  auto_diesel: { name: "Lanka Auto Diesel", category: "Diesel", cpcCode: "LAD", comparisonLabel: "Auto Diesel" },
  xtra_mile_diesel: { name: "Xtra Mile Diesel", category: "Diesel" },
  xtra_green: { name: "Xtra Green", category: "Diesel" },
  industrial_diesel: { name: "Industrial Diesel", category: "Diesel" },
} as const;

export type LankaIocGrade = keyof typeof LANKA_IOC_GRADES;

export interface LankaIocQuote {
  price_lkr: number;
  effective_from_date: string;
  effective_from_time: string | null;
}

export interface LankaIocRevision {
  observed_at_sl: string;
  prices: Record<LankaIocGrade, LankaIocQuote>;
}

export interface LankaIocPricesData {
  source_url: typeof LANKA_IOC_SOURCE;
  last_checked_sl: string;
  revisions: LankaIocRevision[];
}
