"use client";

import { useRouter } from "next/navigation";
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
 * Client-side Executive Summary view.
 * Fetches DRO-level coverage data, renders KPIs, filters, and hierarchy table.
 * Clicking a DRO row drills down to the ROM view.
 */
export function ExecutiveClient() {
  const router = useRouter();
  const { filters, setFilter } = useFilters();
  const { data, isLoading, error } = useCoverageData("DROName", filters);

  function handleDrillDown(droName: string) {
    const params = new URLSearchParams();
    params.set("droName", droName);
    if (filters.period) params.set("period", filters.period);
    if (filters.client) params.set("client", filters.client);
    if (filters.artsMasterChain) params.set("artsMasterChain", filters.artsMasterChain);
    router.push(`/dashboard/rom?${params.toString()}`);
  }

  if (error) {
    return (
      <div className="bg-adv-orange-1 border border-adv-orange-2 rounded-lg p-6 text-adv-green-4">
        <p className="font-semibold">Failed to load coverage data</p>
        <p className="text-sm mt-1 opacity-70">{String(error)}</p>
      </div>
    );
  }

  if (isLoading || !data) {
    return <LoadingState message="Loading executive summary..." />;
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

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <CoverageDonutChart summary={data.summary || defaultSummary} />
        <TrendLineChart trend={data.trend || []} />
        <HierarchyBarChart rows={data.hierarchy} levelLabel="DRO" onBarClick={(name) => setFilter("droName", name)} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <RevenueTrendChart trend={data.trend || []} />
        <CallsTrendChart trend={data.trend || []} />
        <ClientCountTrendChart trend={data.trend || []} />
      </div>

      <div className="bg-cream border border-adv-green-1 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-adv-green-1">
          <h2 className="text-lg font-semibold text-adv-green-4">
            Coverage by DRO
          </h2>
          <p className="text-xs text-adv-green-4 opacity-60 mt-0.5">
            Click a row to drill down to ROM breakdown
          </p>
        </div>
        <HierarchyTable
          rows={data.hierarchy}
          levelLabel="DRO"
          childLevel="ROM"
          onDrillDown={handleDrillDown}
        />
      </div>
    </div>
  );
}
