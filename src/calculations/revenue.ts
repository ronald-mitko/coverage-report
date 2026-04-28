/**
 * Calculates revenue percentage (dollar-weighted coverage).
 * Revenue % = SUM(Total_Valid_Calls * Rate) / SUM(Client Frequency * Rate)
 *
 * @param completedRevenue - SUM(Total_Valid_Calls * $ Rate per Visit)
 * @param targetRevenue - SUM(Client Frequency * $ Rate per Visit)
 * @returns Revenue percentage (0-100+), or 0 if no target revenue
 */
export function calculateRevenuePct(
  completedRevenue: number,
  targetRevenue: number
): number {
  if (targetRevenue === 0) return 0;
  return (completedRevenue / targetRevenue) * 100;
}

/**
 * Calculates revenue remaining for a store/project.
 * Revenue Remaining = (Client Frequency - Total_Valid_Calls) * $ Rate per Visit
 *
 * @param clientFrequency - Target call count
 * @param totalValidCalls - Actual completed calls
 * @param ratePerVisit - Dollar rate per visit
 * @returns Remaining revenue opportunity in dollars (min 0)
 */
export function calculateRevenueRemaining(
  clientFrequency: number,
  totalValidCalls: number,
  ratePerVisit: number
): number {
  const remainingCalls = Math.max(0, clientFrequency - totalValidCalls);
  return remainingCalls * ratePerVisit;
}
