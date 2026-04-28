import { KpiCard } from "./KpiCard";
import { formatPct, formatUSDShort, formatCountShort } from "@/utils/formatters";
import type { SummaryQueryRow } from "@/utils/types";

interface KpiGridProps {
  summary: SummaryQueryRow;
}

/**
 * Grid of 4 top-line KPI cards: Coverage %, Revenue %, Total Calls, Revenue Remaining.
 * Uses abbreviated large values ($1.2M, 340K) per dashboard conventions.
 * Coverage and Revenue cards include progress ring indicators.
 */
export function KpiGrid({ summary }: KpiGridProps) {
  const revenueRemaining = Math.max(
    0,
    (summary.target_revenue || 0) - (summary.completed_revenue || 0)
  );
  const callsRemaining = Math.max(
    0,
    (summary.client_frequency || 0) - (summary.total_valid_calls || 0)
  );

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <KpiCard
        label="Coverage %"
        value={formatPct(summary.coverage_pct || 0)}
        subtitle={`${formatCountShort(summary.total_valid_calls || 0)} of ${formatCountShort(summary.client_frequency || 0)} calls`}
        progress={summary.coverage_pct || 0}
      />
      <KpiCard
        label="Revenue %"
        value={formatPct(summary.revenue_pct || 0)}
        subtitle={`${formatUSDShort(summary.completed_revenue || 0)} of ${formatUSDShort(summary.target_revenue || 0)}`}
        progress={summary.revenue_pct || 0}
      />
      <KpiCard
        label="Completed Calls"
        value={formatCountShort(summary.total_valid_calls || 0)}
        subtitle={`${formatCountShort(callsRemaining)} remaining`}
        trend={callsRemaining > 0 ? "negative" : "positive"}
      />
      <KpiCard
        label="Revenue Remaining"
        value={formatUSDShort(revenueRemaining)}
        trend={revenueRemaining > 5000 ? "negative" : "neutral"}
        subtitle="opportunity to close"
      />
    </div>
  );
}
