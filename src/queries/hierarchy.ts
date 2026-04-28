import { executeQuery } from "@/lib/db";
import { getMaxPeriod } from "./coverage";
import { resolveMccView } from "./mcc-views";

/** DRO names to exclude from all filter dropdowns and queries. */
const EXCLUDED_DROS = ["Hawaii DRO", "North East"];
const EXCLUDED_DRO_SQL = EXCLUDED_DROS.map((_, i) => `@exDro${i}`).join(", ");

function excludedDroParams(): Record<string, string> {
  const p: Record<string, string> = {};
  EXCLUDED_DROS.forEach((name, i) => (p[`exDro${i}`] = name));
  return p;
}

/**
 * Fetches distinct clients for filter dropdown.
 * Scoped to the latest SL period for performance.
 * Uses the team-specific MCC view so client list matches the selected team.
 */
export async function getDistinctClients(team?: string) {
  const maxPeriod = await getMaxPeriod();
  const cfg = resolveMccView(team);
  return executeQuery(
    `SELECT DISTINCT ${cfg.col.client} AS Client
     FROM ${cfg.table} mcc
     WHERE ${cfg.col.period} = @period AND ${cfg.col.client} IS NOT NULL AND ${cfg.col.client} != ''
     ORDER BY Client`,
    { period: Number(maxPeriod) }
  );
}

/**
 * Fetches distinct master chain names for filter dropdown.
 * Scoped to the latest SL period for performance.
 */
export async function getDistinctMasterChains() {
  const maxPeriod = await getMaxPeriod();
  return executeQuery(
    `SELECT DISTINCT ArtsMasterChainName
     FROM dbo.vw_SL_Combined_Claude_Coverage
     WHERE Period = @period AND ArtsMasterChainName IS NOT NULL AND ArtsMasterChainName != ''
     ORDER BY ArtsMasterChainName`,
    { period: maxPeriod }
  );
}

/**
 * Fetches distinct chain names, optionally filtered by master chain.
 * Scoped to the latest SL period for performance.
 */
export async function getDistinctChains(masterChain?: string) {
  const maxPeriod = await getMaxPeriod();
  if (masterChain) {
    return executeQuery(
      `SELECT DISTINCT ArtsChainName
       FROM dbo.vw_SL_Combined_Claude_Coverage
       WHERE Period = @period AND ArtsMasterChainName = @masterChain
         AND ArtsChainName IS NOT NULL AND ArtsChainName != ''
       ORDER BY ArtsChainName`,
      { period: maxPeriod, masterChain }
    );
  }
  return executeQuery(
    `SELECT DISTINCT ArtsChainName
     FROM dbo.vw_SL_Combined_Claude_Coverage
     WHERE Period = @period AND ArtsChainName IS NOT NULL AND ArtsChainName != ''
     ORDER BY ArtsChainName`,
    { period: maxPeriod }
  );
}

/**
 * Fetches distinct DRO names for filter dropdown.
 * Excludes Hawaii DRO and North East.
 */
export async function getDistinctDROs() {
  const maxPeriod = await getMaxPeriod();
  return executeQuery(
    `SELECT DISTINCT DROName
     FROM dbo.vw_SL_Combined_Claude_Coverage
     WHERE Period = @period AND DROName IS NOT NULL AND DROName != ''
       AND DROName NOT IN (${EXCLUDED_DRO_SQL})
     ORDER BY DROName`,
    { period: maxPeriod, ...excludedDroParams() }
  );
}

/**
 * Fetches distinct ROM names, optionally filtered by DRO.
 * Excludes ROMs under excluded DROs.
 */
export async function getDistinctROMs(droName?: string) {
  const maxPeriod = await getMaxPeriod();
  if (droName) {
    return executeQuery(
      `SELECT DISTINCT ROMName
       FROM dbo.vw_SL_Combined_Claude_Coverage
       WHERE Period = @period AND DROName = @droName
         AND ROMName IS NOT NULL AND ROMName != ''
         AND DROName NOT IN (${EXCLUDED_DRO_SQL})
       ORDER BY ROMName`,
      { period: maxPeriod, droName, ...excludedDroParams() }
    );
  }
  return executeQuery(
    `SELECT DISTINCT ROMName
     FROM dbo.vw_SL_Combined_Claude_Coverage
     WHERE Period = @period AND ROMName IS NOT NULL AND ROMName != ''
       AND DROName NOT IN (${EXCLUDED_DRO_SQL})
     ORDER BY ROMName`,
    { period: maxPeriod, ...excludedDroParams() }
  );
}

/**
 * Fetches distinct RS names, optionally filtered by DRO and/or ROM.
 * Excludes RSs under excluded DROs.
 */
export async function getDistinctRSs(droName?: string, romName?: string) {
  const maxPeriod = await getMaxPeriod();
  const extraClauses: string[] = [];
  const extraParams: Record<string, unknown> = {};

  if (droName) {
    extraClauses.push("AND DROName = @droName");
    extraParams.droName = droName;
  }
  if (romName) {
    extraClauses.push("AND ROMName = @romName");
    extraParams.romName = romName;
  }

  return executeQuery(
    `SELECT DISTINCT RSName
     FROM dbo.vw_SL_Combined_Claude_Coverage
     WHERE Period = @period AND RSName IS NOT NULL AND RSName != ''
       AND DROName NOT IN (${EXCLUDED_DRO_SQL})
       ${extraClauses.join(" ")}
     ORDER BY RSName`,
    { period: maxPeriod, ...excludedDroParams(), ...extraParams }
  );
}

/**
 * Fetches distinct teams from SL_Combined for the team filter dropdown.
 * Uses SL_Combined (fast) instead of MCC (17M rows, slow).
 */
export async function getDistinctTeams() {
  const maxPeriod = await getMaxPeriod();
  return executeQuery(
    `SELECT DISTINCT Team
     FROM dbo.vw_SL_Combined_Claude_Coverage
     WHERE Period = @period AND Team IS NOT NULL AND Team != ''
     ORDER BY Team`,
    { period: maxPeriod }
  );
}
