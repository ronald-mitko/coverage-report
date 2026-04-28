/**
 * Location compliance queries.
 *
 * Flags store calls where reps started/finished away from the store
 * or had location services turned off. Data comes from fact_COVERAGE,
 * joined to SL_Combined for hierarchy (DRO/ROM/RS/RSM).
 *
 * A call is a "violation" when VALID_CALL_FLAG = 1 AND any of:
 *   START_DISTANCE_TO_STORE >= 3
 *   FINISH_DISTANCE_TO_STORE >= 3
 *   START_LOCATION_SERVICES_UNAVAILABLE = 1
 *   FINISH_LOCATION_SERVICES_UNAVAILABLE = 1
 */

import { executeQuery } from "@/lib/db";
import type { DashboardFilters } from "@/utils/types";
import { getMaxPeriod } from "./coverage";

/** DRO names to exclude from all queries (consistent with coverage.ts). */
const EXCLUDED_DROS = ["Hawaii DRO", "North East"];

/** Allowed hierarchy columns for GROUP BY (prevents SQL injection). */
const ALLOWED_GROUP_COLUMNS: Record<string, string> = {
  DROName: "sl.DROName",
  ROMName: "sl.ROMName",
  RSName: "sl.RSName",
  RSMName: "sl.RSMName",
};

/**
 * Builds WHERE clauses and params for location compliance queries.
 * Applies hierarchy filters, excluded DROs, and optional period filter.
 */
function buildLocationFilters(filters: DashboardFilters) {
  const clauses: string[] = [];
  const params: Record<string, unknown> = {};

  // Exclude specific DROs
  if (EXCLUDED_DROS.length > 0) {
    const placeholders = EXCLUDED_DROS.map((_, i) => `@excludedDro${i}`);
    clauses.push(`sl.DROName NOT IN (${placeholders.join(", ")})`);
    EXCLUDED_DROS.forEach((name, i) => {
      params[`excludedDro${i}`] = name;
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

/**
 * Returns yesterday's location compliance violations at the rep (RSM) level.
 * Filters fact_COVERAGE by VISIT_DATE = yesterday, joins to SL_Combined
 * for hierarchy. Only returns reps who had at least one violation.
 */
export async function getYesterdayViolations(filters: DashboardFilters) {
  const { whereSQL, params } = buildLocationFilters(filters);

  // Get yesterday's period for the SL_Combined join
  const calResult = await executeQuery<{ Period: string }>(
    `SELECT TOP 1 CAST(Period AS VARCHAR(20)) AS Period
     FROM dbo.dim_SynCalendarDates
     WHERE TransDate = DATEADD(DAY, -1, CAST(GETDATE() AS DATE))`
  );
  const yesterdayPeriod = calResult[0]?.Period || (await getMaxPeriod());
  params.slPeriod = yesterdayPeriod;

  const query = `
    WITH ViolationData AS (
      SELECT
        sl.DROName,
        sl.ROMName,
        sl.RSName,
        sl.RSMName,
        fc.VALID_CALL_FLAG,
        CASE WHEN ISNULL(fc.START_DISTANCE_TO_STORE, 0) >= 3 THEN 1 ELSE 0 END AS start_dist_flag,
        CASE WHEN ISNULL(fc.FINISH_DISTANCE_TO_STORE, 0) >= 3 THEN 1 ELSE 0 END AS finish_dist_flag,
        CASE WHEN fc.START_LOCATION_SERVICES_UNAVAILABLE = 1 THEN 1 ELSE 0 END AS start_loc_flag,
        CASE WHEN fc.FINISH_LOCATION_SERVICES_UNAVAILABLE = 1 THEN 1 ELSE 0 END AS finish_loc_flag,
        CASE WHEN ISNULL(fc.START_DISTANCE_TO_STORE, 0) >= 3
               OR ISNULL(fc.FINISH_DISTANCE_TO_STORE, 0) >= 3
               OR fc.START_LOCATION_SERVICES_UNAVAILABLE = 1
               OR fc.FINISH_LOCATION_SERVICES_UNAVAILABLE = 1
             THEN 1 ELSE 0 END AS any_violation
      FROM dbo.fact_COVERAGE fc
      INNER JOIN dbo.vw_SL_Combined_Claude_Coverage sl
        ON fc.STORE_ID = sl.StoreId
        AND CAST(fc.PERIOD AS VARCHAR(20)) = sl.Period
      WHERE fc.VISIT_DATE >= DATEADD(DAY, -1, CAST(GETDATE() AS DATE))
        AND fc.VISIT_DATE < CAST(GETDATE() AS DATE)
        AND sl.Period = @slPeriod
        ${whereSQL}
    )
    SELECT
      DROName AS dro_name,
      ROMName AS rom_name,
      RSName AS rs_name,
      RSMName AS rsm_name,
      SUM(CAST(VALID_CALL_FLAG AS INT) * any_violation) AS total_violations,
      SUM(CAST(VALID_CALL_FLAG AS INT) * start_dist_flag) AS start_distance_violations,
      SUM(CAST(VALID_CALL_FLAG AS INT) * finish_dist_flag) AS finish_distance_violations,
      SUM(CAST(VALID_CALL_FLAG AS INT) * start_loc_flag) AS start_location_off,
      SUM(CAST(VALID_CALL_FLAG AS INT) * finish_loc_flag) AS finish_location_off,
      SUM(CAST(VALID_CALL_FLAG AS INT)) AS total_valid_calls,
      CASE WHEN SUM(CAST(VALID_CALL_FLAG AS INT)) = 0 THEN 0
           ELSE ROUND(CAST(SUM(CAST(VALID_CALL_FLAG AS INT) * any_violation) AS FLOAT)
                / SUM(CAST(VALID_CALL_FLAG AS INT)) * 100, 1)
      END AS violation_pct
    FROM ViolationData
    GROUP BY DROName, ROMName, RSName, RSMName
    HAVING SUM(CAST(VALID_CALL_FLAG AS INT)) > 0
    ORDER BY total_violations DESC
  `;

  const rows = await executeQuery(query, params);

  // Determine yesterday's display date
  const dateResult = await executeQuery<{ yesterday: string }>(
    "SELECT FORMAT(DATEADD(DAY, -1, CAST(GETDATE() AS DATE)), 'yyyy-MM-dd') AS yesterday"
  );
  const yesterdayDate = dateResult[0]?.yesterday || "";

  return { rows, yesterdayDate };
}

/**
 * Returns location compliance violations grouped by a hierarchy level for
 * a given period. Defaults to the current period from the calendar dimension.
 */
export async function getViolationsByPeriod(
  groupByColumn: string,
  filters: DashboardFilters = {}
) {
  const groupCol = ALLOWED_GROUP_COLUMNS[groupByColumn];
  if (!groupCol) {
    throw new Error(`Invalid group column: ${groupByColumn}`);
  }

  const { whereSQL, params } = buildLocationFilters(filters);

  const mccPeriod = filters.period || (await getMaxPeriod());
  params.mccPeriod = Number(mccPeriod);
  params.slPeriod = mccPeriod;

  const query = `
    WITH ViolationData AS (
      SELECT
        ${groupCol} AS hierarchy_name,
        fc.VALID_CALL_FLAG,
        CASE WHEN ISNULL(fc.START_DISTANCE_TO_STORE, 0) >= 3 THEN 1 ELSE 0 END AS start_dist_flag,
        CASE WHEN ISNULL(fc.FINISH_DISTANCE_TO_STORE, 0) >= 3 THEN 1 ELSE 0 END AS finish_dist_flag,
        CASE WHEN fc.START_LOCATION_SERVICES_UNAVAILABLE = 1 THEN 1 ELSE 0 END AS start_loc_flag,
        CASE WHEN fc.FINISH_LOCATION_SERVICES_UNAVAILABLE = 1 THEN 1 ELSE 0 END AS finish_loc_flag,
        CASE WHEN ISNULL(fc.START_DISTANCE_TO_STORE, 0) >= 3
               OR ISNULL(fc.FINISH_DISTANCE_TO_STORE, 0) >= 3
               OR fc.START_LOCATION_SERVICES_UNAVAILABLE = 1
               OR fc.FINISH_LOCATION_SERVICES_UNAVAILABLE = 1
             THEN 1 ELSE 0 END AS any_violation
      FROM dbo.fact_COVERAGE fc
      INNER JOIN dbo.vw_SL_Combined_Claude_Coverage sl
        ON fc.STORE_ID = sl.StoreId
        AND CAST(fc.PERIOD AS VARCHAR(20)) = sl.Period
      WHERE fc.PERIOD = @mccPeriod
        AND sl.Period = @slPeriod
        ${whereSQL}
    )
    SELECT
      hierarchy_name,
      SUM(CAST(VALID_CALL_FLAG AS INT) * any_violation) AS total_violations,
      SUM(CAST(VALID_CALL_FLAG AS INT) * start_dist_flag) AS start_distance_violations,
      SUM(CAST(VALID_CALL_FLAG AS INT) * finish_dist_flag) AS finish_distance_violations,
      SUM(CAST(VALID_CALL_FLAG AS INT) * start_loc_flag) AS start_location_off,
      SUM(CAST(VALID_CALL_FLAG AS INT) * finish_loc_flag) AS finish_location_off,
      SUM(CAST(VALID_CALL_FLAG AS INT)) AS total_valid_calls,
      CASE WHEN SUM(CAST(VALID_CALL_FLAG AS INT)) = 0 THEN 0
           ELSE ROUND(CAST(SUM(CAST(VALID_CALL_FLAG AS INT) * any_violation) AS FLOAT)
                / SUM(CAST(VALID_CALL_FLAG AS INT)) * 100, 1)
      END AS violation_pct
    FROM ViolationData
    GROUP BY hierarchy_name
    ORDER BY total_violations DESC
  `;

  const rows = await executeQuery(query, params);
  return { rows, effectivePeriod: mccPeriod };
}
