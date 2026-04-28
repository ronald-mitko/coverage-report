/**
 * Team-to-MCC-view routing configuration.
 *
 * Each Fabric view is pre-filtered for specific teams and revenue types.
 * When a user selects a team in the filter bar, we route queries to the
 * corresponding view to avoid scanning unnecessary data.
 *
 * The WM view has different column names than the Claude view, so we use
 * a column mapping (MccColumns) to let each query reference the correct
 * column names for the active view.
 *
 * To add a new team view:
 * 1. Add the table name and column mapping below
 * 2. Add the view name to ALLOWED_TABLES in schema-exploration.ts
 * 3. Verify the schema via /api/schema
 */

/** Column name mapping for an MCC view. */
export interface MccColumns {
  /** SQL column reference for Period (used in WHERE/GROUP BY). */
  period: string;
  /** SQL column reference for StoreID (used in JOIN). */
  storeId: string;
  /** SQL expression for Team (used in JOIN with SL_Combined). */
  team: string;
  /** SQL column reference for Client. */
  client: string;
  /** SQL column reference for Total_Valid_Calls. */
  validCalls: string;
  /** SQL column reference for Client Frequency (target calls). */
  frequency: string;
  /** SQL column reference for $ Rate per Visit. */
  rate: string;
  /** SQL column reference for Start Date. */
  startDate: string;
  /** SQL column reference for End Date. */
  endDate: string;
}

/** Resolved MCC view config — table name + column mapping. */
export interface MccViewConfig {
  table: string;
  col: MccColumns;
}

/** Claude view (default) column mapping. */
const CLAUDE_COLS: MccColumns = {
  period: "mcc.Period",
  storeId: "mcc.StoreID",
  team: "mcc.Team",
  client: "mcc.Client",
  validCalls: "mcc.Total_Valid_Calls",
  frequency: "mcc.[Client Frequency]",
  rate: "mcc.[$ Rate per Visit]",
  startDate: "mcc.[Start Date]",
  endDate: "mcc.[End Date]",
};

/**
 * WM view column mapping.
 *
 * Key differences from Claude view:
 *   Period: varchar (implicit conversion to bigint in WHERE comparison)
 *   StoreId: same type, different casing
 *   Team: no Team column — use literal 'Walmart' for JOIN
 *   Frequency: instead of [Client Frequency]
 *   $RateperVisit: instead of [$ Rate per Visit]
 *   StartDate/EndDate: instead of [Start Date]/[End Date]
 */
const WM_COLS: MccColumns = {
  period: "mcc.Period",
  storeId: "mcc.StoreId",
  team: "'Walmart'",
  client: "mcc.Client",
  validCalls: "mcc.Total_Valid_Calls",
  frequency: "mcc.Frequency",
  rate: "mcc.[$RateperVisit]",
  startDate: "mcc.StartDate",
  endDate: "mcc.EndDate",
};

/** Default MCC view config. */
const DEFAULT_CONFIG: MccViewConfig = {
  table: "dbo.vw_MCC_Call_Summary_Claude",
  col: CLAUDE_COLS,
};

/** Team-specific MCC view configs. */
const TEAM_CONFIG_MAP: Record<string, MccViewConfig> = {
  Walmart: {
    table: "dbo.vw_MCC_Call_Summary_WM",
    col: WM_COLS,
  },
};

/**
 * Resolves the MCC view config based on the active team filter.
 * Returns both the table name and column mapping for building SQL queries.
 *
 * @param teamFilter - The team filter value from DashboardFilters.team
 * @returns MccViewConfig with table name and column references
 */
export function resolveMccView(teamFilter?: string): MccViewConfig {
  if (teamFilter && TEAM_CONFIG_MAP[teamFilter]) {
    return TEAM_CONFIG_MAP[teamFilter];
  }
  return DEFAULT_CONFIG;
}
