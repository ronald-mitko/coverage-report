/** Summary metrics displayed in KPI cards. */
export interface SummaryMetrics {
  coveragePct: number;
  revenuePct: number;
  totalValidCalls: number;
  totalTargetCalls: number;
  totalRevenue: number;
  totalTargetRevenue: number;
  revenueRemaining: number;
}

/** A row in any hierarchy table. */
export interface HierarchyRow {
  name: string;
  level: "DRO" | "ROM" | "RS" | "RSM";
  coveragePct: number;
  revenuePct: number;
  totalValidCalls: number;
  clientFrequency: number;
  completedRevenue: number;
  targetRevenue: number;
  revenueRemaining: number;
  children?: HierarchyRow[];
}

/** A store in the rep priority store list. */
export interface PriorityStore {
  storeId: string;
  storeNumber: string;
  storeName: string;
  city: string;
  state: string;
  client: string;
  artsMasterChain: string;
  artsChain: string;
  coveragePct: number;
  revenuePct: number;
  totalValidCalls: number;
  clientFrequency: number;
  callsRemaining: number;
  revenueRemaining: number;
  startDate: string;
  endDate: string;
  isZeroCoverage: boolean;
}

/** Current cycle info from dim_SynCalendarDates. */
export interface CycleInfo {
  period: number;
  cycleNumber: number;
  startOfCycle: string;
  endOfCycle: string;
  weekOfCycle: number;
  weeksInCycle: number;
  daysRemaining: number;
  daysInCycle: number;
  pctElapsed: number;
}

/** Filter state used across all views. */
export interface DashboardFilters {
  period?: string;
  client?: string;
  artsMasterChain?: string;
  artsChain?: string;
  droName?: string;
  romName?: string;
  rsName?: string;
  rsmName?: string;
  team?: string;
}

/** Raw row shape from coverage hierarchy queries. */
export interface CoverageHierarchyRow {
  hierarchy_name: string;
  total_valid_calls: number;
  client_frequency: number;
  completed_revenue: number;
  target_revenue: number;
  coverage_pct: number;
  revenue_pct: number;
  revenue_remaining: number;
}

/** Raw row shape from period-over-period trend query. */
export interface TrendRow {
  period: string;
  coverage_pct: number;
  revenue_pct: number;
  total_valid_calls: number;
  client_frequency: number;
  completed_revenue: number;
  target_revenue: number;
  client_count: number;
}

/** Row shape from client attention (period-over-period comparison). */
export interface ClientAttentionRow {
  client: string;
  current_calls: number;
  previous_calls: number;
  calls_change: number;
  calls_change_pct: number;
  current_revenue: number;
  previous_revenue: number;
  revenue_change: number;
  revenue_change_pct: number;
  current_coverage_pct: number;
  previous_coverage_pct: number;
  coverage_change: number;
  /** Weeks in the current period (4 or 5). */
  current_weeks: number;
  /** Weeks in the previous period (4 or 5). */
  previous_weeks: number;
  /** Calls per week for current period. */
  current_calls_per_week: number;
  /** Calls per week for previous period. */
  previous_calls_per_week: number;
  /** Per-week calls change (normalized). */
  calls_per_week_change: number;
  /** Per-week calls change % (normalized). */
  calls_per_week_change_pct: number;
  /** Revenue per week for current period. */
  current_revenue_per_week: number;
  /** Revenue per week for previous period. */
  previous_revenue_per_week: number;
  /** Per-week revenue change (normalized). */
  revenue_per_week_change: number;
  /** Per-week revenue change % (normalized). */
  revenue_per_week_change_pct: number;
}

/** Row shape from action items (pace-based alerts for active projects). */
export interface ActionItemRow {
  name: string;
  coverage_pct: number;
  days_elapsed_pct: number;
  pace_pct: number;
  severity: string;
  total_valid_calls: number;
  client_frequency: number;
  calls_remaining: number;
  completed_revenue: number;
  target_revenue: number;
  revenue_remaining: number;
  earliest_start: string;
  latest_end: string;
  days_remaining: number;
}

/** Raw row shape from overall summary query. */
export interface SummaryQueryRow {
  total_valid_calls: number;
  client_frequency: number;
  completed_revenue: number;
  target_revenue: number;
  coverage_pct: number;
  revenue_pct: number;
}

/** Response from the /api/insights endpoint. */
export interface InsightResponse {
  summary: string;
  bullets: string[];
  generatedAt: number;
}

/** Row from location compliance by-period hierarchy query. */
export interface LocationComplianceRow {
  hierarchy_name: string;
  total_violations: number;
  start_distance_violations: number;
  finish_distance_violations: number;
  start_location_off: number;
  finish_location_off: number;
  total_valid_calls: number;
  violation_pct: number;
}

/** Row from yesterday's location compliance violations (rep-level detail). */
export interface LocationViolationYesterdayRow {
  dro_name: string;
  rom_name: string;
  rs_name: string;
  rsm_name: string;
  total_violations: number;
  start_distance_violations: number;
  finish_distance_violations: number;
  start_location_off: number;
  finish_location_off: number;
  total_valid_calls: number;
  violation_pct: number;
}

/** Row from scorecard hierarchy query. */
export interface ScorecardRow {
  hierarchy_name: string;
  rank: number;
  revenue_pct: number;
  revenue_goal_pct: number;
  value_creation: number;
  vc_goal: number;
  vc_goal_pct: number;
  pa_pct: number;
  pa_goal: number;
  pa_goal_pct: number;
  merch_per_call: number;
  merch_goal: number;
  merch_goal_pct: number;
  quality_pct: number;
  quality_goal: number;
  quality_goal_pct: number;
  total_score: number;
}
