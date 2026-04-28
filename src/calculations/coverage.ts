/**
 * Calculates coverage percentage.
 * Coverage % = SUM(Total_Valid_Calls) / SUM(Client Frequency)
 *
 * @param totalValidCalls - Sum of actual completed calls
 * @param clientFrequency - Sum of expected/target calls
 * @returns Coverage percentage (0-100+), or 0 if no target
 */
export function calculateCoveragePct(
  totalValidCalls: number,
  clientFrequency: number
): number {
  if (clientFrequency === 0) return 0;
  return (totalValidCalls / clientFrequency) * 100;
}
