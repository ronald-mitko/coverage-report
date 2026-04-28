"use client";

import { useCoverageData } from "@/hooks/useCoverageData";
import { useFilters } from "@/hooks/useFilters";
import { FilterBar } from "@/components/layout/FilterBar";
import { LoadingState } from "@/components/layout/LoadingState";
import { KpiGrid } from "@/components/kpi/KpiGrid";
import { CoverageDonutChart } from "@/components/charts/CoverageDonutChart";
import { HierarchyBarChart } from "@/components/charts/HierarchyBarChart";
import { TrendLineChart } from "@/components/charts/TrendLineChart";
import { RevenueTrendChart } from "@/components/charts/RevenueTrendChart";
import { CallsTrendChart } from "@/components/charts/CallsTrendChart";
import { ClientCountTrendChart } from "@/components/charts/ClientCountTrendChart";
import { HierarchyTable } from "@/components/tables/HierarchyTable";

/**
 * Client-side Client View.
 * Cross-hierarchy view grouped by Client.
 */
export function ClientViewClient() {
  const { filters, setFilter } = useFilters();
  const { data, isLoading, error } = useCoverageData("Client", filters);

  if (error) {
    return (
      <div className="bg-adv-orange-1 border border-adv-orange-2 rounded-lg p-6 text-adv-green-4">
        <p className="font-semibold">Failed to load Client data</p>
        <p className="text-sm mt-1 opacity-70">{String(error)}</p>
      </div>
    );
  }

  if (isLoading || !data) {
    return <LoadingState message="Loading Client data..." />;
  }

  const defaultSummary = {
    total_valid_calls: 0,
    client_frequency: 0,
    completed_revenue: 0,
    target_revenue: 0,
    coverage_pct: 0,
    revenue_pct: 0,
  };

  return (
    <div>
      <FilterBar />

      <KpiGrid summary={data.summary || defaultSummary} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <CoverageDonutChart summary={data.summary || defaultSummary} />
        <TrendLineChart trend={data.trend || []} />
        <HierarchyBarChart rows={data.hierarchy} levelLabel="Client" onBarClick={(name) => setFilter("client", name)} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <RevenueTrendChart trend={data.trend || []} />
        <CallsTrendChart trend={data.trend || []} />
        <ClientCountTrendChart trend={data.trend || []} />
      </div>

      <div className="bg-cream border border-adv-green-1 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-adv-green-1">
          <h2 className="text-lg font-semibold text-adv-green-4">
            Coverage by Client
          </h2>
          <p className="text-xs text-adv-green-4 opacity-60 mt-0.5">
            Cross-hierarchy view — performance grouped by Client
          </p>
        </div>
        <HierarchyTable
          rows={data.hierarchy}
          levelLabel="Client"
        />
      </div>
    </div>
  );
}
