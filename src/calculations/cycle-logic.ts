/**
 * Determines if a project is currently active.
 * A project is active when referenceDate falls between startDate and endDate (inclusive).
 *
 * @param startDate - Project start date
 * @param endDate - Project end date
 * @param referenceDate - Date to check against (defaults to today)
 */
export function isActiveProject(
  startDate: Date,
  endDate: Date,
  referenceDate: Date = new Date()
): boolean {
  const ref = new Date(referenceDate);
  ref.setHours(0, 0, 0, 0);
  const start = new Date(startDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(endDate);
  end.setHours(0, 0, 0, 0);
  return ref >= start && ref <= end;
}

/**
 * Calculates remaining calls that roll forward to the next cycle.
 * When a cycle completes but the project is still active,
 * uncompleted calls become "possible calls" in the next cycle.
 *
 * @param clientFrequency - Target calls for the completed cycle
 * @param totalValidCalls - Actual calls completed in the cycle
 * @returns Number of calls rolling forward (min 0)
 */
export function calculateRolloverCalls(
  clientFrequency: number,
  totalValidCalls: number
): number {
  return Math.max(0, clientFrequency - totalValidCalls);
}

/**
 * Determines if a date falls within a given cycle.
 *
 * @param date - Date to check
 * @param cycleStart - Cycle start date
 * @param cycleEnd - Cycle end date
 */
export function isWithinCycle(
  date: Date,
  cycleStart: Date,
  cycleEnd: Date
): boolean {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  const start = new Date(cycleStart);
  start.setHours(0, 0, 0, 0);
  const end = new Date(cycleEnd);
  end.setHours(0, 0, 0, 0);
  return d >= start && d <= end;
}
