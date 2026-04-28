import { executeQuery } from "@/lib/db";

/** Minimum period to show in dropdowns (last ~12 months). */
export const MIN_PERIOD = 202501;

/**
 * Fetches distinct periods available for the filter dropdown.
 * Ordered most recent first. Uses SL_Combined (fast) for periods >= 202501.
 */
export async function getAvailablePeriods() {
  const query = `
    SELECT DISTINCT Period, Period AS period_text
    FROM dbo.vw_SL_Combined_Claude_Coverage
    WHERE Period >= @minPeriod
    ORDER BY Period DESC
  `;
  return executeQuery(query, { minPeriod: String(MIN_PERIOD) });
}

/**
 * Fetches the current cycle info from the calendar dimension.
 * Returns cycle boundaries for today's date.
 */
export async function getCurrentCycle() {
  const query = `
    SELECT TOP 1
      TransDate,
      Period,
      CycleNumber,
      StartOfCycle,
      EndOfCycle,
      WeekOfCycle,
      WeeksInCycle,
      DaysRemainingInCycle,
      DaysInCycle_Syndicated,
      [Perc_Elapsed-Syndicated] AS pct_elapsed
    FROM dbo.dim_SynCalendarDates
    WHERE TransDate = CAST(GETDATE() AS DATE)
  `;
  return executeQuery(query);
}

/**
 * Fetches cycle boundaries for a given period number.
 */
export async function getCycleForPeriod(period: number) {
  const query = `
    SELECT TOP 1
      Period,
      CycleNumber,
      StartOfCycle,
      EndOfCycle,
      WeeksInCycle,
      DaysInCycle_Syndicated,
      DaysRemainingInCycle
    FROM dbo.dim_SynCalendarDates
    WHERE Period = @period
    ORDER BY TransDate
  `;
  return executeQuery(query, { period });
}
