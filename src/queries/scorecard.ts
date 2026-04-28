/**
 * Scorecard queries.
 *
 * Compares actual performance against goals derived from 2025 baselines
 * for 5 weighted metrics, rolled up by hierarchy (DRO/ROM/RS/RSM).
 *
 * Metrics & weights (CVS excluded, total divisor = 0.86):
 *   1. Revenue Earned  (40%)  — MCC Revenue % vs 97% goal
 *   2. Value Creation   (12.5%) — dollar composite vs 2025+5%
 *   3. Positive Action  (12.5%) — PA/Opportunities vs 2025+5% (capped 60%)
 *   4. Merch Units/Call (12.5%) — Merch/Calls vs 2025+5%
 *   5. Quality Execution(8.5%)  — binary pass-fail rate vs 2025+5%
 *
 * Goals are self-calculating: 2025 annual totals / 12 * 1.05.
 * 2025 baselines are cached for 24 hours (they never change mid-year).
 */

import { executeQuery } from "@/lib/db";
import type { DashboardFilters } from "@/utils/types";
import { getMaxPeriod } from "./coverage";
import { resolveMccView } from "./mcc-views";

/** DRO names to exclude (consistent with coverage.ts). */
const EXCLUDED_DROS = ["Hawaii DRO", "North East"];

/** Teams to exclude from the scorecard (no scorecard metrics for these). */
const EXCLUDED_TEAMS = ["SSF", "CVS"];

/** Allowed hierarchy columns for GROUP BY. */
const ALLOWED_GROUP_COLUMNS: Record<string, string> = {
  DROName: "sl.DROName",
  ROMName: "sl.ROMName",
  RSName: "sl.RSName",
  RSMName: "sl.RSMName",
};

/** Value Creation constants. */
const VC_UNIT_COST = 5;
const VC_CASE_COUNT = 12;
const VC_VELOCITY = 8;
const VC_DISPLAY = 1.7;

/** Value Creation SQL expression (same for actuals and baselines). */
const VC_EXPR = `
  (ISNULL(FixedOOS_Reported_Count, 0) * ${VC_UNIT_COST * VC_CASE_COUNT})
+ (ISNULL(FixedVoid_Reported_Count, 0) * ${VC_UNIT_COST * VC_CASE_COUNT * VC_VELOCITY})
+ (ISNULL(CutIn_Reported_Count, 0) * ${VC_CASE_COUNT * VC_UNIT_COST * VC_VELOCITY})
+ (ISNULL(Tagged_Reported_Count, 0) * ${VC_CASE_COUNT * VC_UNIT_COST})
+ (ISNULL(PackOut_Shelf, 0) * ${VC_UNIT_COST})
+ (ISNULL(PackOut_Display, 0) * ${VC_UNIT_COST * VC_DISPLAY})
+ (ISNULL(Cases_Sold, 0) * ${VC_UNIT_COST * VC_CASE_COUNT})
`;

/**
 * Quality Execution per-call expression.
 * A call passes (1) if BOTH:
 *   Positive_Display_Responses / Total_Display_Questions >= 0.60
 *   Total_Positive_Responses / Total_Response_Denominator >= 0.60
 */
const QUALITY_EXEC_EXPR = `
  CASE
    WHEN ISNULL(Total_Display_Questions, 0) > 0
     AND ISNULL(Total_Response_Denominator, 0) > 0
     AND CAST(ISNULL(Positive_Display_Responses, 0) AS FLOAT)
         / Total_Display_Questions >= 0.60
     AND CAST(ISNULL(Total_Positive_Responses, 0) AS FLOAT)
         / Total_Response_Denominator >= 0.60
    THEN 1 ELSE 0
  END
`;

/** 24-hour cache for 2025 baselines (they never change mid-year). */
let baselineCache: { data: Map<string, BaselineRow>; ts: number } | null = null;
const BASELINE_CACHE_MS = 24 * 60 * 60 * 1000;

interface BaselineRow {
  store_id: string;
  vc_goal: number;
  pa_goal_pct: number;
  merch_goal_per_call: number;
  quality_goal_pct: number;
}

/**
 * Fetches 2025 baselines per STORE_ID, cached for 24 hours.
 * Goals: annual total / 12 * 1.05; ratio goals use the /12 cancellation.
 * Positive Action % goal is capped at 60%.
 */
async function get2025Baselines(): Promise<Map<string, BaselineRow>> {
  const now = Date.now();
  if (baselineCache && now - baselineCache.ts < BASELINE_CACHE_MS) {
    return baselineCache.data;
  }

  const query = `
    SELECT
      STORE_ID AS store_id,
      SUM(${VC_EXPR}) / 12.0 * 1.05 AS vc_goal,
      CASE WHEN SUM(ISNULL(Distribution_Opportunities, 0)) = 0 THEN 0
        ELSE CASE
          WHEN CAST(SUM(ISNULL(Positive_Action_vs_Opportunities, 0)) AS FLOAT)
               * 1.05 / SUM(ISNULL(Distribution_Opportunities, 0)) > 0.60
          THEN 0.60
          ELSE CAST(SUM(ISNULL(Positive_Action_vs_Opportunities, 0)) AS FLOAT)
               * 1.05 / SUM(ISNULL(Distribution_Opportunities, 0))
        END
      END AS pa_goal_pct,
      CASE WHEN SUM(CAST(ISNULL(VALID_CALL_FLAG, 0) AS INT)) = 0 THEN 0
        ELSE CAST(SUM(LEAST(ISNULL(Merchandized_Units, 0), 1000)) AS FLOAT)
             * 1.05 / SUM(CAST(ISNULL(VALID_CALL_FLAG, 0) AS INT))
      END AS merch_goal_per_call,
      CASE WHEN SUM(CAST(ISNULL(VALID_CALL_FLAG, 0) AS INT)) = 0 THEN 0
        ELSE CAST(SUM(${QUALITY_EXEC_EXPR}) AS FLOAT)
             * 1.05 / SUM(CAST(ISNULL(VALID_CALL_FLAG, 0) AS INT))
      END AS quality_goal_pct
    FROM dbo.vw_Coverage_Distribution_MerchRollup
    WHERE PERIOD >= 202501 AND PERIOD <= 202512
    GROUP BY STORE_ID
  `;

  const rows = await executeQuery<BaselineRow>(query);
  const map = new Map<string, BaselineRow>();
  for (const row of rows) {
    map.set(row.store_id, row);
  }

  baselineCache = { data: map, ts: now };
  return map;
}

/**
 * Builds WHERE clauses and params for scorecard queries.
 * Filters on hierarchy (from SL_Combined) and excluded DROs.
 */
function buildScorecardFilters(filters: DashboardFilters) {
  const clauses: string[] = [];
  const params: Record<string, unknown> = {};

  if (EXCLUDED_DROS.length > 0) {
    const placeholders = EXCLUDED_DROS.map((_, i) => `@excludedDro${i}`);
    clauses.push(`sl.DROName NOT IN (${placeholders.join(", ")})`);
    EXCLUDED_DROS.forEach((name, i) => {
      params[`excludedDro${i}`] = name;
    });
  }

  if (EXCLUDED_TEAMS.length > 0) {
    const placeholders = EXCLUDED_TEAMS.map((_, i) => `@excludedTeam${i}`);
    clauses.push(`sl.Team NOT IN (${placeholders.join(", ")})`);
    EXCLUDED_TEAMS.forEach((name, i) => {
      params[`excludedTeam${i}`] = name;
    });
  }

  if (filters.droName) {
    clauses.push("sl.DROName = @droName");
    params.droName = filters.droName;
  }
  if (filters.romName) {
    clauses.push("sl.ROMName = @romName");
    params.romName = filters.romName;
  }
  if (filters.rsName) {
    clauses.push("sl.RSName = @rsName");
    params.rsName = filters.rsName;
  }
  if (filters.rsmName) {
    clauses.push("sl.RSMName = @rsmName");
    params.rsmName = filters.rsmName;
  }
  if (filters.team) {
    clauses.push("sl.Team = @team");
    params.team = filters.team;
  }

  return {
    whereSQL: clauses.length > 0 ? `AND ${clauses.join(" AND ")}` : "",
    params,
  };
}

/** Supported time-range views for the scorecard. */
export type ScorecardTimeView = "cycle" | "yesterday" | "lastweek" | "ytd";

/**
 * Builds a date/period WHERE clause for the actuals CTE based on the time view.
 * - cycle: current period
 * - yesterday: VISIT_DATE = yesterday
 * - lastweek: VISIT_DATE in last 7 days
 * - ytd: all 2026 periods so far
 */
function buildTimeFilter(timeView: ScorecardTimeView): {
  timeSQL: string;
  timeParams: Record<string, unknown>;
} {
  switch (timeView) {
    case "yesterday":
      return {
        timeSQL: `v.VISIT_DATE >= DATEADD(DAY, -1, CAST(GETDATE() AS DATE))
                  AND v.VISIT_DATE < CAST(GETDATE() AS DATE)`,
        timeParams: {},
      };
    case "lastweek":
      return {
        timeSQL: `v.VISIT_DATE >= DATEADD(DAY, -7, CAST(GETDATE() AS DATE))
                  AND v.VISIT_DATE < CAST(GETDATE() AS DATE)`,
        timeParams: {},
      };
    case "ytd":
      return {
        timeSQL: `v.PERIOD >= 202601 AND v.PERIOD <= @currentPeriod`,
        timeParams: {},
      };
    case "cycle":
    default:
      return {
        timeSQL: `v.PERIOD = @currentPeriod`,
        timeParams: {},
      };
  }
}

/**
 * Returns scorecard data grouped by hierarchy level.
 * Joins actuals from vw_Coverage_Distribution_MerchRollup with
 * 2025 baselines (cached) and Revenue % from MCC.
 * Results ranked by total_score DESC.
 */
export async function getScorecardByHierarchy(
  groupByColumn: string,
  filters: DashboardFilters = {},
  timeView: ScorecardTimeView = "cycle"
) {
  const groupCol = ALLOWED_GROUP_COLUMNS[groupByColumn];
  if (!groupCol) {
    throw new Error(`Invalid group column: ${groupByColumn}`);
  }

  const { whereSQL, params } = buildScorecardFilters(filters);

  const currentPeriod = filters.period || (await getMaxPeriod());
  params.currentPeriod = Number(currentPeriod);
  params.slPeriod = currentPeriod;

  const { timeSQL } = buildTimeFilter(timeView);

  // For YTD, also need the VC goal to be multiplied by number of periods
  // We calculate it in SQL for simplicity
  const ytdGoalMultiplier =
    timeView === "ytd"
      ? `(SELECT COUNT(DISTINCT Period) FROM dbo.dim_SynCalendarDates
          WHERE Period >= 202601 AND Period <= @currentPeriod)`
      : "1";

  // Revenue % from MCC (reuse existing pattern)
  const cfg = resolveMccView(filters.team);
  const c = cfg.col;

  // Build the MCC filter — need period filter for revenue
  const mccTimeSQL =
    timeView === "ytd"
      ? `${c.period} >= 202601 AND ${c.period} <= @currentPeriod`
      : timeView === "yesterday" || timeView === "lastweek"
        ? `${c.period} = @currentPeriod`
        : `${c.period} = @currentPeriod`;

  if (filters.team) {
    params.team = filters.team;
  }

  const query = `
    WITH
    /* Actuals from the merch rollup view */
    ActualData AS (
      SELECT
        v.STORE_ID,
        SUM(${VC_EXPR}) AS vc_actual,
        SUM(ISNULL(Positive_Action_vs_Opportunities, 0)) AS pa_actual,
        SUM(ISNULL(Distribution_Opportunities, 0)) AS opp_actual,
        SUM(LEAST(ISNULL(Merchandized_Units, 0), 1000)) AS merch_actual,
        SUM(CAST(ISNULL(VALID_CALL_FLAG, 0) AS INT)) AS calls_actual,
        SUM(${QUALITY_EXEC_EXPR}) AS quality_passes
      FROM dbo.vw_Coverage_Distribution_MerchRollup v
      WHERE ${timeSQL}
      GROUP BY v.STORE_ID
    ),
    /* Revenue % from MCC (existing Revenue % calculation) */
    RevenueByHierarchy AS (
      SELECT
        ${groupCol} AS hierarchy_name,
        CASE WHEN SUM(${c.frequency} * COALESCE(${c.rate}, 0)) = 0 THEN 0
          ELSE SUM(${c.validCalls} * COALESCE(${c.rate}, 0))
               / SUM(${c.frequency} * COALESCE(${c.rate}, 0)) * 100
        END AS revenue_pct
      FROM ${cfg.table} mcc
      INNER JOIN dbo.vw_SL_Combined_Claude_Coverage sl
        ON ${c.storeId} = TRY_CAST(sl.StoreId AS BIGINT)
        AND ${c.team} = sl.Team
      WHERE ${mccTimeSQL}
        AND sl.Period = @slPeriod
        ${whereSQL}
      GROUP BY ${groupCol}
    )
    SELECT
      ${groupCol} AS hierarchy_name,
      /* Revenue metric */
      ISNULL(rev.revenue_pct, 0) AS revenue_pct,
      CASE WHEN ISNULL(rev.revenue_pct, 0) / 97.0 > 1 THEN 1.0
        ELSE ISNULL(rev.revenue_pct, 0) / 97.0
      END AS revenue_goal_pct,
      /* Value Creation */
      SUM(a.vc_actual) AS value_creation,
      0 AS vc_goal,
      0 AS vc_goal_pct,
      /* Positive Action % */
      CASE WHEN SUM(a.opp_actual) = 0 THEN 0
        ELSE CAST(SUM(a.pa_actual) AS FLOAT) / SUM(a.opp_actual)
      END AS pa_pct,
      0 AS pa_goal,
      0 AS pa_goal_pct,
      /* Merch per Call */
      CASE WHEN SUM(a.calls_actual) = 0 THEN 0
        ELSE CAST(SUM(a.merch_actual) AS FLOAT) / SUM(a.calls_actual)
      END AS merch_per_call,
      0 AS merch_goal,
      0 AS merch_goal_pct,
      /* Quality % */
      CASE WHEN SUM(a.calls_actual) = 0 THEN 0
        ELSE CAST(SUM(a.quality_passes) AS FLOAT) / SUM(a.calls_actual)
      END AS quality_pct,
      0 AS quality_goal,
      0 AS quality_goal_pct,
      /* Placeholder total_score — computed in application layer */
      0 AS total_score
    FROM ActualData a
    INNER JOIN dbo.vw_SL_Combined_Claude_Coverage sl
      ON a.STORE_ID = sl.StoreId
      AND sl.Period = @slPeriod
    LEFT JOIN RevenueByHierarchy rev
      ON ${groupCol} = rev.hierarchy_name
    WHERE 1=1 ${whereSQL}
    GROUP BY ${groupCol}, rev.revenue_pct
    ORDER BY ${groupCol}
  `;

  const rawRows = await executeQuery<{
    hierarchy_name: string;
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
  }>(query, params);

  // Fetch cached 2025 baselines to compute goals in application layer
  const baselines = await get2025Baselines();

  // We need store-level data to compute goals per hierarchy.
  // Fetch the mapping of stores → hierarchy for this groupBy column.
  const storeHierarchyQuery = `
    SELECT DISTINCT sl.StoreId AS store_id, ${groupCol} AS hierarchy_name
    FROM dbo.vw_SL_Combined_Claude_Coverage sl
    WHERE sl.Period = @slPeriod
      ${whereSQL}
  `;
  const storeMapping = await executeQuery<{
    store_id: string;
    hierarchy_name: string;
  }>(storeHierarchyQuery, params);

  // Aggregate baselines by hierarchy
  const goalsByHierarchy = new Map<
    string,
    { vcGoal: number; paGoalNum: number; paGoalDen: number; merchGoalNum: number; merchGoalDen: number; qualityGoalNum: number; qualityGoalDen: number }
  >();

  for (const sm of storeMapping) {
    const bl = baselines.get(sm.store_id);
    if (!bl) continue;
    const existing = goalsByHierarchy.get(sm.hierarchy_name) || {
      vcGoal: 0,
      paGoalNum: 0,
      paGoalDen: 0,
      merchGoalNum: 0,
      merchGoalDen: 0,
      qualityGoalNum: 0,
      qualityGoalDen: 0,
    };
    existing.vcGoal += bl.vc_goal;
    // For ratio goals, we need to sum numerators and denominators separately
    // then compute the ratio. We store the per-store goal ratios weighted by
    // store call volume. Since we don't have per-store call counts in baselines,
    // we use the goal ratio directly and weight by store count.
    // Actually, the baseline query already has the ratio per store.
    // To aggregate properly: avg weighted by calls is ideal, but we approximate
    // with a simple store-count weighted average for now.
    existing.paGoalNum += bl.pa_goal_pct;
    existing.paGoalDen += 1;
    existing.merchGoalNum += bl.merch_goal_per_call;
    existing.merchGoalDen += 1;
    existing.qualityGoalNum += bl.quality_goal_pct;
    existing.qualityGoalDen += 1;
    goalsByHierarchy.set(sm.hierarchy_name, existing);
  }

  // YTD: VC goal multiplied by number of periods
  let ytdPeriodCount = 1;
  if (timeView === "ytd") {
    const countResult = await executeQuery<{ cnt: number }>(
      `SELECT COUNT(DISTINCT CAST(Period AS INT)) AS cnt
       FROM dbo.dim_SynCalendarDates
       WHERE Period >= 202601 AND Period <= @currentPeriod`,
      { currentPeriod: Number(currentPeriod) }
    );
    ytdPeriodCount = countResult[0]?.cnt || 1;
  }

  // Compute final rows with goals and total score
  const scoredRows = rawRows.map((row) => {
    const goals = goalsByHierarchy.get(row.hierarchy_name);
    const vcGoal = (goals?.vcGoal || 0) * ytdPeriodCount;
    const paGoal = goals && goals.paGoalDen > 0 ? goals.paGoalNum / goals.paGoalDen : 0;
    const merchGoal = goals && goals.merchGoalDen > 0 ? goals.merchGoalNum / goals.merchGoalDen : 0;
    const qualityGoal = goals && goals.qualityGoalDen > 0 ? goals.qualityGoalNum / goals.qualityGoalDen : 0;

    const revenueGoalPct = Math.min(row.revenue_pct / 97, 1);
    const vcGoalPct = vcGoal === 0 ? 0 : Math.min(row.value_creation / vcGoal, 1);
    const paGoalPct = paGoal === 0 ? 0 : Math.min(row.pa_pct / paGoal, 1);
    const merchGoalPct = merchGoal === 0 ? 0 : Math.min(row.merch_per_call / merchGoal, 1);
    const qualityGoalPct = qualityGoal === 0 ? 0 : Math.min(row.quality_pct / qualityGoal, 1);

    const totalScore =
      (revenueGoalPct * 0.4 +
        vcGoalPct * 0.125 +
        paGoalPct * 0.125 +
        merchGoalPct * 0.125 +
        qualityGoalPct * 0.085) /
      0.86;

    return {
      ...row,
      vc_goal: Math.round(vcGoal * 100) / 100,
      vc_goal_pct: Math.round(vcGoalPct * 10000) / 10000,
      pa_goal: Math.round(paGoal * 10000) / 10000,
      pa_goal_pct: Math.round(paGoalPct * 10000) / 10000,
      merch_goal: Math.round(merchGoal * 100) / 100,
      merch_goal_pct: Math.round(merchGoalPct * 10000) / 10000,
      quality_goal: Math.round(qualityGoal * 10000) / 10000,
      quality_goal_pct: Math.round(qualityGoalPct * 10000) / 10000,
      revenue_goal_pct: Math.round(revenueGoalPct * 10000) / 10000,
      total_score: Math.round(totalScore * 10000) / 10000,
    };
  });

  // Sort by total_score DESC and add rank
  scoredRows.sort((a, b) => b.total_score - a.total_score);
  const rankedRows = scoredRows.map((row, i) => ({
    ...row,
    rank: i + 1,
  }));

  return { rows: rankedRows, effectivePeriod: currentPeriod, timeView };
}
