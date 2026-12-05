import type { LanguageCode } from "../types/fuel";

export interface UiStrings {
  nav: {
    home: string;
    archive: string;
    trends: string;
    analysis: string;
    globalOil: string;
    aboutPortal: string;
    portalSubtitle: string;
  };
  home: {
    title: string;
    subtitle: string;
    sourceNote: string;
    liveStatusTitle: string;
    productCategoryEyebrow: string;
  };
  archive: {
    badge: string;
    title: string;
    subtitle: string;
    firstRecord: string;
    firstRecordNote: string;
    datasetSize: string;
    datasetSizeNote: string;
    sectionEyebrow: string;
    sectionTitle: string;
    sectionSubtitle: string;
    sectionSourceNote: string;
    exportCsv: string;
  };
  footer: {
    tagline: string;
    aboutPortal: string;
    copyright: string;
    source: string;
  };
}

const sourceNotes: Record<LanguageCode, string> = {
  en: "Retail and industrial fuel tariffs published by the Ceylon Petroleum Corporation (CEYPETCO)",
  si: "ලංකා ඛනිජ තෙල් නීතිගත සංස්ථාව (CEYPETCO) ප්‍රකාශයට පත් කරන සිල්ලර සහ කාර්මික ඉන්ධන මිල",
  ta: "இலங்கை பெற்றோலியக் கூட்டுத்தாபனம் (CEYPETCO) வெளியிடும் சில்லறை மற்றும் தொழில்துறை எரிபொருள் விலைகள்",
};

const EN_STRINGS: UiStrings = {
  nav: {
    home: "HOME",
    archive: "HISTORICAL PRICE ARCHIVE",
    trends: "TRENDS",
    analysis: "ANALYSIS",
    globalOil: "GLOBAL CRUDE OIL PRICE",
    aboutPortal: "ABOUT THE PORTAL",
    portalSubtitle: "Analytics & Pricing Portal",
  },
  home: {
    title: "Current market rates",
    subtitle: "Current rates for retail and industrial fuel products",
    sourceNote: sourceNotes.en,
    liveStatusTitle: "Current pricing",
    productCategoryEyebrow: "PRODUCT CATEGORY",
  },
  archive: {
    badge: "PRICE HISTORY",
    title: "Explore the historical price archive",
    subtitle:
      "Browse CeylonOctane Analytics' published fuel prices from 1990 onward. Use the filters to find a date or focus on one fuel product.",
    firstRecord: "FIRST RECORD",
    firstRecordNote: "Earliest fuel record",
    datasetSize: "DATASET SIZE",
    datasetSizeNote: "Fuel price records",
    sectionEyebrow: "FUEL PRICES ARCHIVE",
    sectionTitle: "Historical fuel prices",
    sectionSubtitle: "Published price figures in Sri Lankan rupees.",
    sectionSourceNote: sourceNotes.en,
    exportCsv: "EXPORT CSV",
  },
  footer: {
    tagline:
      "Delivering dependable fuel analytics, market rate tracking, and historical price intelligence.",
    aboutPortal: "ABOUT THE PORTAL",
    copyright: "© 2026 CeylonOctane Analytics. All rights reserved.",
    source: "Data sourced from Ceylon Petroleum Corporation (CEYPETCO)",
  },
};

const DICTIONARY: Record<LanguageCode, UiStrings> = {
  en: EN_STRINGS,
  si: {
    ...EN_STRINGS,
    nav: {
      ...EN_STRINGS.nav,
      home: "මුල් පිටුව",
      archive: "ඓතිහාසික මිල ලේඛනය",
      trends: "ප්‍රවණතා",
      analysis: "විශ්ලේෂණය",
      globalOil: "ගෝලීය බොරතෙල් මිල",
      aboutPortal: "පෝටලය ගැන",
      portalSubtitle: "මිල සහ විශ්ලේෂණ ද්වාරය",
    },
    home: {
      title: "වත්මන් වෙළඳපොළ මිල ගණන්",
      subtitle: "සිල්ලර සහ කාර්මික ඉන්ධන නිෂ්පාදන සඳහා වත්මන් මිල ගණන්",
      sourceNote: sourceNotes.si,
      liveStatusTitle: "වත්මන් මිල",
      productCategoryEyebrow: "නිෂ්පාදන කාණ්ඩය",
    },
    archive: {
      badge: "මිල ඉතිහාසය",
      title: "ඓතිහාසික මිල ලේඛනය බලන්න",
      subtitle: "1990 සිට CeylonOctane Analytics හි පළ කළ ඉන්ධන මිල බලන්න. දිනයක් හෝ ඉන්ධන වර්ගයක් සොයා ගැනීමට පෙරහන් භාවිත කරන්න.",
      firstRecord: "පළමු වාර්තාව",
      firstRecordNote: "පැරණිතම ඉන්ධන මිල වාර්තාව",
      datasetSize: "වාර්තා ගණන",
      datasetSizeNote: "ඉන්ධන මිල වාර්තා",
      sectionEyebrow: "ඉන්ධන මිල ලේඛනය",
      sectionTitle: "ඓතිහාසික ඉන්ධන මිල",
      sectionSubtitle: "ප්‍රකාශිත මිල ශ්‍රී ලංකා රුපියල්වලින්.",
      sectionSourceNote: sourceNotes.si,
      exportCsv: "CSV බාගන්න",
    },
    footer: {
      tagline: "ඉන්ධන මිල නිරීක්ෂණය, විශ්ලේෂණය සහ ඓතිහාසික මිල දත්ත.",
      aboutPortal: "පෝටලය ගැන",
      copyright: "© 2026 CeylonOctane Analytics. සියලු හිමිකම් ඇවිරිණි.",
      source: "දත්ත මූලාශ්‍රය: ලංකා ඛනිජ තෙල් නීතිගත සංස්ථාව (CEYPETCO)",
    },
  },
  ta: {
    ...EN_STRINGS,
    nav: {
      ...EN_STRINGS.nav,
      home: "முகப்பு",
      archive: "வரலாற்று விலை ஆவணம்",
      trends: "போக்குகள்",
      analysis: "பகுப்பாய்வு",
      globalOil: "உலகளாவிய கச்சா எண்ணெய் விலை",
      aboutPortal: "போர்டல் பற்றி",
      portalSubtitle: "விலை மற்றும் பகுப்பாய்வுத் தளம்",
    },
    home: {
      title: "தற்போதைய சந்தை விலைகள்",
      subtitle: "சில்லறை மற்றும் தொழில்துறை எரிபொருள் பொருட்களுக்கான தற்போதைய விலைகள்",
      sourceNote: sourceNotes.ta,
      liveStatusTitle: "தற்போதைய விலை",
      productCategoryEyebrow: "தயாரிப்பு வகை",
    },
    archive: {
      badge: "விலை வரலாறு",
      title: "வரலாற்று விலைக் காப்பகத்தைப் பாருங்கள்",
      subtitle: "1990 முதல் CeylonOctane Analytics தளத்தில் வெளியான எரிபொருள் விலைகளைப் பாருங்கள். தேதி அல்லது எரிபொருள் வகையைக் கண்டறிய வடிகட்டிகளைப் பயன்படுத்தவும்.",
      firstRecord: "முதல் பதிவு",
      firstRecordNote: "மிகப் பழைய எரிபொருள் விலைப் பதிவு",
      datasetSize: "பதிவுகளின் எண்ணிக்கை",
      datasetSizeNote: "எரிபொருள் விலைப் பதிவுகள்",
      sectionEyebrow: "எரிபொருள் விலைக் காப்பகம்",
      sectionTitle: "வரலாற்று எரிபொருள் விலைகள்",
      sectionSubtitle: "இலங்கை ரூபாயில் வெளியிடப்பட்ட விலைகள்.",
      sectionSourceNote: sourceNotes.ta,
      exportCsv: "CSV பதிவிறக்கு",
    },
    footer: {
      tagline: "எரிபொருள் விலைக் கண்காணிப்பு, பகுப்பாய்வு மற்றும் வரலாற்று விலைத் தரவு.",
      aboutPortal: "தளத்தைப் பற்றி",
      copyright: "© 2026 CeylonOctane Analytics. அனைத்து உரிமைகளும் பாதுகாக்கப்பட்டவை.",
      source: "தரவு ஆதாரம்: இலங்கை பெற்றோலியக் கூட்டுத்தாபனம் (CEYPETCO)",
    },
  },
};

export function getStrings(lang: LanguageCode): UiStrings {
  return DICTIONARY[lang] ?? EN_STRINGS;
}
