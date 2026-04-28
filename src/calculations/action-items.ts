export type ActionItemSeverity = "critical" | "warning" | "info";

export interface ActionItem {
  severity: ActionItemSeverity;
  type:
    | "red_flag"
    | "warning"
    | "revenue_alert"
    | "zero_coverage"
    | "cycle_risk";
  message: string;
  entityName: string;
  coveragePct?: number;
  revenueRemaining?: number;
}

/**
 * Generates action items based on coverage thresholds.
 *
 * Thresholds (from CLAUDE.md):
 * - Red flag: Coverage < 50% on active project
 * - Warning: Coverage 50-80% on active project ending within current cycle
 * - Revenue alert: Revenue remaining > threshold on projects ending soon
 * - Zero coverage: Active projects with 0 calls made
 */
export function generateActionItems(
  entityName: string,
  coveragePct: number,
  isActive: boolean,
  endingThisCycle: boolean,
  revenueRemaining: number,
  revenueThreshold: number = 5000
): ActionItem[] {
  const items: ActionItem[] = [];

  if (!isActive) return items;

  if (coveragePct === 0) {
    items.push({
      severity: "critical",
      type: "zero_coverage",
      message: `${entityName} has 0% coverage on an active project.`,
      entityName,
      coveragePct,
    });
  } else if (coveragePct < 50) {
    items.push({
      severity: "critical",
      type: "red_flag",
      message: `${entityName} is at ${coveragePct.toFixed(1)}% coverage — significantly below target.`,
      entityName,
      coveragePct,
    });
  } else if (coveragePct < 80 && endingThisCycle) {
    items.push({
      severity: "warning",
      type: "warning",
      message: `${entityName} is at ${coveragePct.toFixed(1)}% coverage with the project ending this cycle.`,
      entityName,
      coveragePct,
    });
  }

  if (revenueRemaining > revenueThreshold && endingThisCycle) {
    items.push({
      severity: "warning",
      type: "revenue_alert",
      message: `${entityName} has $${revenueRemaining.toLocaleString()} revenue remaining on a project ending soon.`,
      entityName,
      revenueRemaining,
    });
  }

  return items;
}
