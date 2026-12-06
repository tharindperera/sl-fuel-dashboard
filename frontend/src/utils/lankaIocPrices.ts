import type { CurrentRateProduct } from "../types/fuel";
import { LANKA_IOC_GRADES, type LankaIocGrade, type LankaIocRevision } from "../types/lankaIoc";

export const lankaIocGrades = Object.keys(LANKA_IOC_GRADES) as LankaIocGrade[];

function priceDifference(price: number, baseline: number) {
  return (Math.round(price * 100) - Math.round(baseline * 100)) / 100;
}

export function lankaIocRateCards(current: LankaIocRevision, previous?: LankaIocRevision) {
  return lankaIocGrades.map((code, index) => {
    const grade = LANKA_IOC_GRADES[code];
    const quote = current.prices[code];
    const prior = previous?.prices[code].price_lkr;
    const product = {
      code,
      ...quote,
      display_order: index + 1,
      category: grade.category,
      full_name: grade.name,
      unit: "per litre",
    };
    if (prior === undefined) {
      return { ...product, previous_price_lkr: null, delta_lkr: null, delta_pct: null, change_direction: null };
    }
    const delta = priceDifference(quote.price_lkr, prior);
    return {
      ...product,
      previous_price_lkr: prior,
      delta_lkr: delta,
      delta_pct: Math.round(delta / prior * 10_000) / 100,
      change_direction: delta > 0 ? "up" as const : delta < 0 ? "down" as const : "unchanged" as const,
    };
  });
}

export function compareLankaIocPrices(cpcProducts: CurrentRateProduct[], revision: LankaIocRevision) {
  const cpcByCode = new Map(cpcProducts.map((product) => [product.code, product]));
  return lankaIocGrades.flatMap((code) => {
    const grade = LANKA_IOC_GRADES[code];
    if (!("cpcCode" in grade)) return [];
    const cpc = cpcByCode.get(grade.cpcCode);
    if (!cpc || cpc.unit !== "per litre" || cpc.price_lkr <= 0) return [];

    const ioc = revision.prices[code];
    const difference = priceDifference(cpc.price_lkr, ioc.price_lkr);
    return [{
      code,
      label: grade.comparisonLabel,
      cpc,
      ioc,
      difference,
      differencePct: difference / ioc.price_lkr * 100,
    }];
  });
}
