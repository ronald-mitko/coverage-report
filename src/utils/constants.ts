/** Advantage Solutions brand color tokens. */
export const BRAND_COLORS = {
  cream: "#FFF3E3",
  green1: "#AFFFD7",
  green2: "#00C48D",
  green3: "#007B4E",
  green4: "#14332D",
  purple1: "#D8C7F4",
  purple2: "#AD96E9",
  purple3: "#7348C6",
  orange1: "#FECC97",
  orange2: "#FFB653",
  orange3: "#FF9527",
  yellow1: "#F9E285",
  yellow2: "#FEDC00",
  yellow3: "#FFCF00",
} as const;

/** Action item thresholds. */
export const THRESHOLDS = {
  COVERAGE_RED_FLAG: 50,
  COVERAGE_WARNING: 80,
  REVENUE_ALERT_DEFAULT: 5000,
} as const;

/** Display terminology mapping (per brand guidelines). */
export const TERMINOLOGY: Record<string, string> = {
  DROName: "DRO",
  ROMName: "ROM",
  RSName: "RS",
  RSMName: "Rep",
  employees: "Teammates",
  consumers: "People",
  "consumers (retail)": "Shoppers",
  "retail customers": "Retailers",
  "manufacturer clients": "Brands",
} as const;

/** Hierarchy levels in order from top to bottom. */
export const HIERARCHY_ORDER = ["DRO", "ROM", "RS", "RSM"] as const;

/** Maps hierarchy levels to their database column names. */
export const HIERARCHY_COLUMN_MAP: Record<string, string> = {
  DRO: "DROName",
  ROM: "ROMName",
  RS: "RSName",
  RSM: "RSMName",
} as const;
