import { executeQuery } from "@/lib/db";
import type { DashboardFilters } from "@/utils/types";
import { resolveMccView, type MccViewConfig } from "./mcc-views";

/** DRO names to exclude from all queries. */
const EXCLUDED_DROS = ["Hawaii DRO", "North East"];

/** Allowed hierarchy columns for GROUP BY (prevents SQL injection). */
const ALLOWED_GROUP_COLUMNS: Record<string, string> = {
  DROName: "sl.DROName",
  ROMName: "sl.ROMName",
  RSName: "sl.RSName",
  RSMName: "sl.RSMName",
  Client: "mcc.Client",
  ArtsMasterChainName: "sl.ArtsMasterChainName",
  ArtsChainName: "sl.ArtsChainName",
};

/** Cached current period from calendar. Refreshed every 10 minutes. */
let cachedCurrentPeriod: string | null = null;
let currentPeriodFetchedAt = 0;
const PERIOD_CACHE_MS = 10 * 60 * 1000;

/**
 * Returns the current Period based on today's date from the calendar dimension.
 * Falls back to max SL period if calendar lookup fails.
 */
export async function getMaxPeriod(): Promise<string> {
  const now = Date.now();
  if (cachedCurrentPeriod && now - currentPeriodFetchedAt < PERIOD_CACHE_MS) {
    return cachedCurrentPeriod;
  }

  // Use calendar table to get today's period
  const calResult = await executeQuery<{ Period: string }>(
    `SELECT TOP 1 CAST(Period AS VARCHAR(20)) AS Period
     FROM dbo.dim_SynCalendarDates
     WHERE TransDate = CAST(GETDATE() AS DATE)`
  );

  if (calResult[0]?.Period) {
    cachedCurrentPeriod = calResult[0].Period;
    currentPeriodFetchedAt = now;
    return cachedCurrentPeriod;
  }

  // Fallback: max period from SL
  const result = await executeQuery<{ max_period: string }>(
    "SELECT MAX(Period) AS max_period FROM dbo.vw_SL_Combined_Claude_Coverage"
  );
  cachedCurrentPeriod = result[0]?.max_period || "202602";
  currentPeriodFetchedAt = now;
  return cachedCurrentPeriod;
}

/**
 * Checks if a period exists in SL_Combined (cached alongside max period).
 * If it does, returns the period as-is. If not, returns the max SL period.
 */
async function resolveSlPeriod(mccPeriod: string): Promise<string> {
  const maxPeriod = await getMaxPeriod();
  if (Number(mccPeriod) > Number(maxPeriod)) {
    return maxPeriod;
  }
  return mccPeriod;
}

/**
 * Builds WHERE clauses and params from dashboard filters.
 * MCC is filtered to the requested period.
 * SL is filtered to the matching period, or max SL period if it doesn't exist.
 *
 * Revenue Type and Team filters are handled at the Fabric view level.
 * Always applies a period filter for performance (17M+ rows in MCC).
 */
async function buildFilterClauses(filters: DashboardFilters) {
  const clauses: string[] = [];
  const params: Record<string, unknown> = {};

  const maxPeriod = await getMaxPeriod();
  const mccPeriod = filters.period || maxPeriod;
  const slPeriod = await resolveSlPeriod(mccPeriod);

  const cfg = resolveMccView(filters.team);
  const c = cfg.col;

  // Always filter both tables by period for performance
  clauses.push(`${c.period} = @mccPeriod`);
  params.mccPeriod = Number(mccPeriod);
  clauses.push("sl.Period = @slPeriod");
  params.slPeriod = slPeriod;

  // Exclude specific DROs
  if (EXCLUDED_DROS.length > 0) {
    const placeholders = EXCLUDED_DROS.map((_, i) => `@excludedDro${i}`);
    clauses.push(`sl.DROName NOT IN (${placeholders.join(", ")})`);
    EXCLUDED_DROS.forEach((name, i) => {
      params[`excludedDro${i}`] = name;
    });
  }

  if (filters.client) {
    clauses.push(`${c.client} = @client`);
    params.client = filters.client;
  }
  if (filters.artsMasterChain) {
    clauses.push("sl.ArtsMasterChainName = @artsMasterChain");
    params.artsMasterChain = filters.artsMasterChain;
  }
  if (filters.artsChain) {
    clauses.push("sl.ArtsChainName = @artsChain");
    params.artsChain = filters.artsChain;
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
    effectivePeriod: mccPeriod,
    slPeriod,
    cfg,
  };
}

/**
 * Fetches coverage and revenue metrics aggregated by a given hierarchy level.
 * Uses CTEs for readability per code standards.
 *
 * JOINs MCC to SL_Combined for hierarchy/chain data.
 * Period matching: uses the same period when SL has it,
 * falls back to SL max period when MCC period is newer.
 * JOIN on StoreID + Team (period filtered separately on each table).
 */
export async function getCoverageByHierarchy(
  groupByColumn: string,
  filters: DashboardFilters = {}
) {
  const groupCol = ALLOWED_GROUP_COLUMNS[groupByColumn];
  if (!groupCol) {
    throw new Error(`Invalid group column: ${groupByColumn}`);
  }

  const { whereSQL, params, effectivePeriod, cfg } =
    await buildFilterClauses(filters);
  const c = cfg.col;

  const query = `
    WITH JoinedData AS (
      SELECT
        ${groupCol} AS hierarchy_name,
        ${c.validCalls} AS Total_Valid_Calls,
        ${c.frequency} AS [Client Frequency],
        COALESCE(${c.rate}, 0) AS rate_per_visit
      FROM ${cfg.table} mcc
      INNER JOIN dbo.vw_SL_Combined_Claude_Coverage sl
        ON ${c.storeId} = TRY_CAST(sl.StoreId AS BIGINT)
        AND ${c.team} = sl.Team
      WHERE 1=1
        ${whereSQL}
    ),
    Aggregated AS (
      SELECT
        hierarchy_name,
        SUM(Total_Valid_Calls) AS total_valid_calls,
        SUM([Client Frequency]) AS client_frequency,
        SUM(Total_Valid_Calls * rate_per_visit) AS completed_revenue,
        SUM([Client Frequency] * rate_per_visit) AS target_revenue
      FROM JoinedData
      GROUP BY hierarchy_name
    )
    SELECT
      hierarchy_name,
      total_valid_calls,
      client_frequency,
      completed_revenue,
      target_revenue,
      CASE
        WHEN client_frequency = 0 THEN 0
        ELSE CAST(total_valid_calls AS FLOAT) / client_frequency * 100
      END AS coverage_pct,
      CASE
        WHEN target_revenue = 0 THEN 0
        ELSE completed_revenue / target_revenue * 100
      END AS revenue_pct,
      CASE
        WHEN target_revenue - completed_revenue < 0 THEN 0
        ELSE target_revenue - completed_revenue
      END AS revenue_remaining
    FROM Aggregated
    ORDER BY hierarchy_name
  `;

  return { rows: await executeQuery(query, params), effectivePeriod };
}

/**
 * Fetches overall summary KPI metrics (no grouping).
 * Returns a single row with totals across all data matching filters.
 */
export async function getOverallSummary(filters: DashboardFilters = {}) {
  const { whereSQL, params, effectivePeriod, cfg } =
    await buildFilterClauses(filters);
  const c = cfg.col;

  const query = `
    SELECT
      SUM(${c.validCalls}) AS total_valid_calls,
      SUM(${c.frequency}) AS client_frequency,
      SUM(${c.validCalls} * COALESCE(${c.rate}, 0)) AS completed_revenue,
      SUM(${c.frequency} * COALESCE(${c.rate}, 0)) AS target_revenue,
      CASE
        WHEN SUM(${c.frequency}) = 0 THEN 0
        ELSE CAST(SUM(${c.validCalls}) AS FLOAT) / SUM(${c.frequency}) * 100
      END AS coverage_pct,
      CASE
        WHEN SUM(${c.frequency} * COALESCE(${c.rate}, 0)) = 0 THEN 0
        ELSE SUM(${c.validCalls} * COALESCE(${c.rate}, 0))
             / SUM(${c.frequency} * COALESCE(${c.rate}, 0)) * 100
      END AS revenue_pct
    FROM ${cfg.table} mcc
    INNER JOIN dbo.vw_SL_Combined_Claude_Coverage sl
      ON ${c.storeId} = TRY_CAST(sl.StoreId AS BIGINT)
      AND ${c.team} = sl.Team
    WHERE 1=1
      ${whereSQL}
  `;

  return { rows: await executeQuery(query, params), effectivePeriod };
}

/**
 * Fetches coverage and revenue trends across the last N periods.
 * Returns one row per period with aggregated metrics.
 * Hierarchy/client/chain filters still apply; period filter is replaced
 * with a range of the last `periodCount` periods up to the current one.
 */
export async function getCoverageTrend(
  filters: DashboardFilters = {},
  periodCount = 6
) {
  const currentPeriod = await getMaxPeriod();
  const cfg = resolveMccView(filters.team);
  const c = cfg.col;

  // Build non-period filter clauses
  const clauses: string[] = [];
  const params: Record<string, unknown> = {};

  if (EXCLUDED_DROS.length > 0) {
    const placeholders = EXCLUDED_DROS.map((_, i) => `@exDro${i}`);
    clauses.push(`sl.DROName NOT IN (${placeholders.join(", ")})`);
    EXCLUDED_DROS.forEach((name, i) => {
      params[`exDro${i}`] = name;
    });
  }
  if (filters.client) {
    clauses.push(`${c.client} = @client`);
    params.client = filters.client;
  }
  if (filters.artsMasterChain) {
    clauses.push("sl.ArtsMasterChainName = @artsMasterChain");
    params.artsMasterChain = filters.artsMasterChain;
  }
  if (filters.artsChain) {
    clauses.push("sl.ArtsChainName = @artsChain");
    params.artsChain = filters.artsChain;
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

  const filterSQL = clauses.length > 0 ? `AND ${clauses.join(" AND ")}` : "";
  params.currentPeriod = Number(currentPeriod);
  params.periodCount = periodCount;

  const query = `
    WITH RecentPeriods AS (
      SELECT DISTINCT TOP (@periodCount) Period
      FROM dbo.vw_SL_Combined_Claude_Coverage
      WHERE Period <= @currentPeriod
      ORDER BY Period DESC
    )
    SELECT
      CAST(${c.period} AS VARCHAR(20)) AS period,
      SUM(${c.validCalls}) AS total_valid_calls,
      SUM(${c.frequency}) AS client_frequency,
      SUM(${c.validCalls} * COALESCE(${c.rate}, 0)) AS completed_revenue,
      SUM(${c.frequency} * COALESCE(${c.rate}, 0)) AS target_revenue,
      COUNT(DISTINCT ${c.client}) AS client_count,
      CASE
        WHEN SUM(${c.frequency}) = 0 THEN 0
        ELSE CAST(SUM(${c.validCalls}) AS FLOAT) / SUM(${c.frequency}) * 100
      END AS coverage_pct,
      CASE
        WHEN SUM(${c.frequency} * COALESCE(${c.rate}, 0)) = 0 THEN 0
        ELSE SUM(${c.validCalls} * COALESCE(${c.rate}, 0))
             / SUM(${c.frequency} * COALESCE(${c.rate}, 0)) * 100
      END AS revenue_pct
    FROM ${cfg.table} mcc
    INNER JOIN dbo.vw_SL_Combined_Claude_Coverage sl
      ON ${c.storeId} = TRY_CAST(sl.StoreId AS BIGINT)
      AND ${c.team} = sl.Team
      AND CAST(${c.period} AS VARCHAR(20)) = sl.Period
    WHERE ${c.period} IN (SELECT Period FROM RecentPeriods)
      AND sl.Period IN (SELECT CAST(Period AS VARCHAR(20)) FROM RecentPeriods)
      ${filterSQL}
    GROUP BY ${c.period}
    ORDER BY ${c.period} ASC
  `;

  return executeQuery(query, params);
}

/**
 * Compares client performance between the current period and previous period.
 * Returns one row per client with current/previous metrics and deltas.
 * Sorted by biggest revenue drop first to surface clients needing attention.
 */
export async function getClientAttention(filters: DashboardFilters = {}) {
  const currentPeriod = filters.period || (await getMaxPeriod());
  const cfg = resolveMccView(filters.team);
  const c = cfg.col;

  // Build non-period filter clauses (same pattern as getCoverageTrend)
  const clauses: string[] = [];
  const params: Record<string, unknown> = {};

  if (EXCLUDED_DROS.length > 0) {
    const placeholders = EXCLUDED_DROS.map((_, i) => `@exDro${i}`);
    clauses.push(`sl.DROName NOT IN (${placeholders.join(", ")})`);
    EXCLUDED_DROS.forEach((name, i) => {
      params[`exDro${i}`] = name;
    });
  }
  if (filters.artsMasterChain) {
    clauses.push("sl.ArtsMasterChainName = @artsMasterChain");
    params.artsMasterChain = filters.artsMasterChain;
  }
  if (filters.artsChain) {
    clauses.push("sl.ArtsChainName = @artsChain");
    params.artsChain = filters.artsChain;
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

  const filterSQL = clauses.length > 0 ? `AND ${clauses.join(" AND ")}` : "";
  params.currentPeriod = Number(currentPeriod);

  const query = `
    WITH PrevPeriod AS (
      SELECT MAX(Period) AS prev_period
      FROM dbo.vw_SL_Combined_Claude_Coverage
      WHERE Period < CAST(@currentPeriod AS VARCHAR(20))
    ),
    CurrentWeeks AS (
      SELECT COALESCE(CAST(COUNT(DISTINCT TransDate) AS FLOAT) / 7.0, 4) AS weeks
      FROM dbo.dim_SynCalendarDates
      WHERE Period = @currentPeriod
    ),
    PrevWeeks AS (
      SELECT COALESCE(CAST(COUNT(DISTINCT TransDate) AS FLOAT) / 7.0, 4) AS weeks
      FROM dbo.dim_SynCalendarDates
      WHERE Period = TRY_CAST((SELECT prev_period FROM PrevPeriod) AS BIGINT)
    ),
    CurrentData AS (
      SELECT
        ${c.client} AS Client,
        SUM(${c.validCalls}) AS calls,
        SUM(${c.frequency}) AS target_calls,
        SUM(${c.validCalls} * COALESCE(${c.rate}, 0)) AS revenue,
        SUM(${c.frequency} * COALESCE(${c.rate}, 0)) AS target_revenue,
        CASE
          WHEN SUM(${c.frequency}) = 0 THEN 0
          ELSE CAST(SUM(${c.validCalls}) AS FLOAT) / SUM(${c.frequency}) * 100
        END AS coverage_pct
      FROM ${cfg.table} mcc
      INNER JOIN dbo.vw_SL_Combined_Claude_Coverage sl
        ON ${c.storeId} = TRY_CAST(sl.StoreId AS BIGINT)
        AND ${c.team} = sl.Team
      WHERE ${c.period} = @currentPeriod
        AND sl.Period = CAST(@currentPeriod AS VARCHAR(20))
        ${filterSQL}
      GROUP BY ${c.client}
    ),
    PrevData AS (
      SELECT
        ${c.client} AS Client,
        SUM(${c.validCalls}) AS calls,
        SUM(${c.frequency}) AS target_calls,
        SUM(${c.validCalls} * COALESCE(${c.rate}, 0)) AS revenue,
        SUM(${c.frequency} * COALESCE(${c.rate}, 0)) AS target_revenue,
        CASE
          WHEN SUM(${c.frequency}) = 0 THEN 0
          ELSE CAST(SUM(${c.validCalls}) AS FLOAT) / SUM(${c.frequency}) * 100
        END AS coverage_pct
      FROM ${cfg.table} mcc
      INNER JOIN dbo.vw_SL_Combined_Claude_Coverage sl
        ON ${c.storeId} = TRY_CAST(sl.StoreId AS BIGINT)
        AND ${c.team} = sl.Team
      CROSS JOIN PrevPeriod pp
      WHERE ${c.period} = TRY_CAST(pp.prev_period AS BIGINT)
        AND sl.Period = pp.prev_period
        ${filterSQL}
      GROUP BY ${c.client}
    )
    SELECT
      COALESCE(c.Client, p.Client) AS client,
      COALESCE(c.calls, 0) AS current_calls,
      COALESCE(p.calls, 0) AS previous_calls,
      COALESCE(c.calls, 0) - COALESCE(p.calls, 0) AS calls_change,
      CASE
        WHEN COALESCE(p.calls, 0) = 0 THEN 0
        ELSE (CAST(COALESCE(c.calls, 0) - COALESCE(p.calls, 0) AS FLOAT) / p.calls) * 100
      END AS calls_change_pct,
      COALESCE(c.revenue, 0) AS current_revenue,
      COALESCE(p.revenue, 0) AS previous_revenue,
      COALESCE(c.revenue, 0) - COALESCE(p.revenue, 0) AS revenue_change,
      CASE
        WHEN COALESCE(p.revenue, 0) = 0 THEN 0
        ELSE (COALESCE(c.revenue, 0) - COALESCE(p.revenue, 0)) / p.revenue * 100
      END AS revenue_change_pct,
      COALESCE(c.coverage_pct, 0) AS current_coverage_pct,
      COALESCE(p.coverage_pct, 0) AS previous_coverage_pct,
      COALESCE(c.coverage_pct, 0) - COALESCE(p.coverage_pct, 0) AS coverage_change,
      COALESCE(cw.weeks, 4) AS current_weeks,
      COALESCE(pw.weeks, 4) AS previous_weeks,
      CASE WHEN COALESCE(cw.weeks, 4) = 0 THEN 0
        ELSE CAST(COALESCE(c.calls, 0) AS FLOAT) / COALESCE(cw.weeks, 4)
      END AS current_calls_per_week,
      CASE WHEN COALESCE(pw.weeks, 4) = 0 THEN 0
        ELSE CAST(COALESCE(p.calls, 0) AS FLOAT) / COALESCE(pw.weeks, 4)
      END AS previous_calls_per_week,
      CASE WHEN COALESCE(cw.weeks, 4) = 0 THEN 0
        ELSE CAST(COALESCE(c.calls, 0) AS FLOAT) / COALESCE(cw.weeks, 4)
      END -
      CASE WHEN COALESCE(pw.weeks, 4) = 0 THEN 0
        ELSE CAST(COALESCE(p.calls, 0) AS FLOAT) / COALESCE(pw.weeks, 4)
      END AS calls_per_week_change,
      CASE
        WHEN COALESCE(p.calls, 0) = 0 OR COALESCE(pw.weeks, 4) = 0 THEN 0
        ELSE (
          (CAST(COALESCE(c.calls, 0) AS FLOAT) / COALESCE(cw.weeks, 4))
          - (CAST(COALESCE(p.calls, 0) AS FLOAT) / COALESCE(pw.weeks, 4))
        ) / (CAST(COALESCE(p.calls, 0) AS FLOAT) / COALESCE(pw.weeks, 4)) * 100
      END AS calls_per_week_change_pct,
      CASE WHEN COALESCE(cw.weeks, 4) = 0 THEN 0
        ELSE COALESCE(c.revenue, 0) / COALESCE(cw.weeks, 4)
      END AS current_revenue_per_week,
      CASE WHEN COALESCE(pw.weeks, 4) = 0 THEN 0
        ELSE COALESCE(p.revenue, 0) / COALESCE(pw.weeks, 4)
      END AS previous_revenue_per_week,
      CASE WHEN COALESCE(cw.weeks, 4) = 0 THEN 0
        ELSE COALESCE(c.revenue, 0) / COALESCE(cw.weeks, 4)
      END -
      CASE WHEN COALESCE(pw.weeks, 4) = 0 THEN 0
        ELSE COALESCE(p.revenue, 0) / COALESCE(pw.weeks, 4)
      END AS revenue_per_week_change,
      CASE
        WHEN COALESCE(p.revenue, 0) = 0 OR COALESCE(pw.weeks, 4) = 0 THEN 0
        ELSE (
          (COALESCE(c.revenue, 0) / COALESCE(cw.weeks, 4))
          - (COALESCE(p.revenue, 0) / COALESCE(pw.weeks, 4))
        ) / (COALESCE(p.revenue, 0) / COALESCE(pw.weeks, 4)) * 100
      END AS revenue_per_week_change_pct
    FROM CurrentData c
    FULL OUTER JOIN PrevData p ON c.Client = p.Client
    CROSS JOIN CurrentWeeks cw
    CROSS JOIN PrevWeeks pw
    ORDER BY revenue_per_week_change ASC
  `;

  // Get the previous period value for display
  const prevResult = await executeQuery<{ prev_period: string }>(
    `SELECT MAX(Period) AS prev_period FROM dbo.vw_SL_Combined_Claude_Coverage WHERE Period < @cp`,
    { cp: String(currentPeriod) }
  );

  const rows = await executeQuery(query, params);
  return {
    rows,
    currentPeriod: String(currentPeriod),
    previousPeriod: prevResult[0]?.prev_period || "",
  };
}

/** Allowed group-by columns for action items (prevents SQL injection). */
const ACTION_GROUP_COLUMNS: Record<string, string> = {
  Client: "mcc.Client",
  DROName: "sl.DROName",
  ROMName: "sl.ROMName",
  RSName: "sl.RSName",
  RSMName: "sl.RSMName",
};

/**
 * Returns action items for active projects, comparing coverage % against
 * % of days elapsed in each project's timeline (Start Date → End Date).
 * Pace = coverage_pct / days_elapsed_pct * 100.
 * Sorted by pace ascending (most behind first).
 *
 * @param groupBy — column to group by: Client, DROName, ROMName, RSName, RSMName
 */
export async function getActionItems(
  filters: DashboardFilters = {},
  groupBy = "Client"
) {
  const groupCol = ACTION_GROUP_COLUMNS[groupBy];
  if (!groupCol) {
    throw new Error(`Invalid action items group column: ${groupBy}`);
  }

  const { whereSQL, params, effectivePeriod, cfg } =
    await buildFilterClauses(filters);
  const c = cfg.col;

  const query = `
    WITH ActiveData AS (
      SELECT
        ${groupCol} AS group_name,
        ${c.validCalls} AS Total_Valid_Calls,
        ${c.frequency} AS [Client Frequency],
        COALESCE(${c.rate}, 0) AS rate_per_visit,
        ${c.startDate} AS start_date,
        ${c.endDate} AS end_date,
        CASE
          WHEN DATEDIFF(DAY, ${c.startDate}, ${c.endDate}) <= 0 THEN 100.0
          ELSE CAST(DATEDIFF(DAY, ${c.startDate}, CAST(GETDATE() AS DATE)) AS FLOAT)
               / DATEDIFF(DAY, ${c.startDate}, ${c.endDate}) * 100
        END AS store_elapsed_pct
      FROM ${cfg.table} mcc
      INNER JOIN dbo.vw_SL_Combined_Claude_Coverage sl
        ON ${c.storeId} = TRY_CAST(sl.StoreId AS BIGINT)
        AND ${c.team} = sl.Team
      WHERE CAST(GETDATE() AS DATE) BETWEEN ${c.startDate} AND ${c.endDate}
        ${whereSQL}
    ),
    GroupAgg AS (
      SELECT
        group_name,
        SUM(Total_Valid_Calls) AS total_calls,
        SUM([Client Frequency]) AS target_calls,
        SUM(Total_Valid_Calls * rate_per_visit) AS completed_rev,
        SUM([Client Frequency] * rate_per_visit) AS target_rev,
        MIN(start_date) AS earliest_start,
        MAX(end_date) AS latest_end,
        ${groupBy === "Client"
          ? `CASE
              WHEN DATEDIFF(DAY, MIN(start_date), MAX(end_date)) <= 0 THEN 100.0
              ELSE CAST(DATEDIFF(DAY, MIN(start_date), CAST(GETDATE() AS DATE)) AS FLOAT)
                   / DATEDIFF(DAY, MIN(start_date), MAX(end_date)) * 100
            END`
          : `CASE
              WHEN SUM([Client Frequency]) = 0 THEN 0
              ELSE SUM(store_elapsed_pct * [Client Frequency]) / SUM([Client Frequency])
            END`
        } AS days_elapsed_pct,
        DATEDIFF(DAY, CAST(GETDATE() AS DATE), MAX(end_date)) AS days_remaining
      FROM ActiveData
      GROUP BY group_name
    )
    SELECT
      group_name AS name,
      CASE
        WHEN target_calls = 0 THEN 0
        ELSE CAST(total_calls AS FLOAT) / target_calls * 100
      END AS coverage_pct,
      days_elapsed_pct,
      CASE
        WHEN days_elapsed_pct = 0 THEN 100
        WHEN target_calls = 0 THEN 100
        ELSE (CAST(total_calls AS FLOAT) / target_calls * 100) / days_elapsed_pct * 100
      END AS pace_pct,
      CASE
        WHEN days_elapsed_pct = 0 THEN 'on_track'
        WHEN target_calls = 0 THEN 'on_track'
        WHEN (CAST(total_calls AS FLOAT) / target_calls * 100) / days_elapsed_pct * 100 < 95 THEN 'critical'
        WHEN (CAST(total_calls AS FLOAT) / target_calls * 100) / days_elapsed_pct * 100 < 97 THEN 'warning'
        WHEN (CAST(total_calls AS FLOAT) / target_calls * 100) / days_elapsed_pct * 100 <= 100 THEN 'on_track'
        ELSE 'ahead'
      END AS severity,
      total_calls AS total_valid_calls,
      target_calls AS client_frequency,
      CASE WHEN target_calls - total_calls < 0 THEN 0 ELSE target_calls - total_calls END AS calls_remaining,
      completed_rev AS completed_revenue,
      target_rev AS target_revenue,
      CASE WHEN target_rev - completed_rev < 0 THEN 0 ELSE target_rev - completed_rev END AS revenue_remaining,
      CAST(earliest_start AS VARCHAR(10)) AS earliest_start,
      CAST(latest_end AS VARCHAR(10)) AS latest_end,
      days_remaining
    FROM GroupAgg
    ORDER BY
      CASE
        WHEN days_elapsed_pct = 0 OR target_calls = 0 THEN 999
        ELSE (CAST(total_calls AS FLOAT) / target_calls * 100) / days_elapsed_pct * 100
      END ASC
  `;

  const rows = await executeQuery(query, params);
  return {
    rows,
    currentPeriod: effectivePeriod,
  };
}

/**
 * Returns store-level priority list for active projects.
 * Sorted by revenue remaining (highest opportunity first).
 * Flags stores with zero coverage on active projects.
 */
export async function getPriorityStores(filters: DashboardFilters = {}) {
  const { whereSQL, params, effectivePeriod, cfg } =
    await buildFilterClauses(filters);
  const c = cfg.col;

  const query = `
    SELECT TOP 500
      CAST(${c.storeId} AS VARCHAR(20)) AS storeId,
      sl.StoreNumber AS storeNumber,
      sl.StoreName AS storeName,
      sl.City AS city,
      sl.State AS state,
      ${c.client} AS client,
      sl.ArtsMasterChainName AS artsMasterChain,
      sl.ArtsChainName AS artsChain,
      SUM(${c.validCalls}) AS totalValidCalls,
      SUM(${c.frequency}) AS clientFrequency,
      CASE
        WHEN SUM(${c.frequency}) = 0 THEN 0
        ELSE CAST(SUM(${c.validCalls}) AS FLOAT) / SUM(${c.frequency}) * 100
      END AS coveragePct,
      CASE
        WHEN SUM(${c.frequency} * COALESCE(${c.rate}, 0)) = 0 THEN 0
        ELSE SUM(${c.validCalls} * COALESCE(${c.rate}, 0))
             / SUM(${c.frequency} * COALESCE(${c.rate}, 0)) * 100
      END AS revenuePct,
      CASE
        WHEN SUM(${c.frequency}) - SUM(${c.validCalls}) < 0 THEN 0
        ELSE SUM(${c.frequency}) - SUM(${c.validCalls})
      END AS callsRemaining,
      CASE
        WHEN SUM(${c.frequency} * COALESCE(${c.rate}, 0))
             - SUM(${c.validCalls} * COALESCE(${c.rate}, 0)) < 0 THEN 0
        ELSE SUM(${c.frequency} * COALESCE(${c.rate}, 0))
             - SUM(${c.validCalls} * COALESCE(${c.rate}, 0))
      END AS revenueRemaining,
      CAST(MIN(${c.startDate}) AS VARCHAR(10)) AS startDate,
      CAST(MAX(${c.endDate}) AS VARCHAR(10)) AS endDate,
      CASE WHEN SUM(${c.validCalls}) = 0 THEN 1 ELSE 0 END AS isZeroCoverage
    FROM ${cfg.table} mcc
    INNER JOIN dbo.vw_SL_Combined_Claude_Coverage sl
      ON ${c.storeId} = TRY_CAST(sl.StoreId AS BIGINT)
      AND ${c.team} = sl.Team
    WHERE CAST(GETDATE() AS DATE) BETWEEN ${c.startDate} AND ${c.endDate}
      ${whereSQL}
    GROUP BY
      ${c.storeId}, sl.StoreNumber, sl.StoreName, sl.City, sl.State,
      ${c.client}, sl.ArtsMasterChainName, sl.ArtsChainName
    ORDER BY
      revenueRemaining DESC
  `;

  const rows = await executeQuery(query, params);
  return {
    stores: rows.map((r: Record<string, unknown>) => ({
      ...r,
      isZeroCoverage: r.isZeroCoverage === 1 || r.isZeroCoverage === true,
    })),
    currentPeriod: effectivePeriod,
  };
}
