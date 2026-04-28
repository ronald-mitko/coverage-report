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
 * Client-side Chain View.
 * Cross-hierarchy view grouped by ArtsMasterChain → ArtsChain.
 */
export function ChainClient() {
  const { filters, setFilter } = useFilters();

  const { data: masterData, isLoading: masterLoading, error } =
    useCoverageData("ArtsMasterChainName", filters);

  const { data: chainData, isLoading: chainLoading } =
    useCoverageData("ArtsChainName", filters);

  const isLoading = masterLoading || chainLoading;

  if (error) {
    return (
      <div className="bg-adv-orange-1 border border-adv-orange-2 rounded-lg p-6 text-adv-green-4">
        <p className="font-semibold">Failed to load Chain data</p>
        <p className="text-sm mt-1 opacity-70">{String(error)}</p>
      </div>
    );
  }

  if (isLoading || !masterData) {
    return <LoadingState message="Loading Chain data..." />;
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

      <KpiGrid summary={masterData.summary || defaultSummary} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <CoverageDonutChart summary={masterData.summary || defaultSummary} />
        <TrendLineChart trend={masterData.trend || []} />
        <HierarchyBarChart rows={masterData.hierarchy} levelLabel="Master Chain" onBarClick={(name) => setFilter("artsMasterChain", name)} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <RevenueTrendChart trend={masterData.trend || []} />
        <CallsTrendChart trend={masterData.trend || []} />
        <ClientCountTrendChart trend={masterData.trend || []} />
      </div>

      <div className="space-y-6">
        <div className="bg-cream border border-adv-green-1 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-adv-green-1">
            <h2 className="text-lg font-semibold text-adv-green-4">
              Coverage by Master Chain
            </h2>
            <p className="text-xs text-adv-green-4 opacity-60 mt-0.5">
              Performance grouped by ArtsMasterChain
            </p>
          </div>
          <HierarchyTable
            rows={masterData.hierarchy}
            levelLabel="Master Chain"
          />
        </div>

        {chainData && chainData.hierarchy.length > 0 && (
          <div className="bg-cream border border-adv-green-1 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-adv-green-1">
              <h2 className="text-lg font-semibold text-adv-green-4">
                Coverage by Chain
              </h2>
              <p className="text-xs text-adv-green-4 opacity-60 mt-0.5">
                Detailed breakdown by ArtsChain
              </p>
            </div>
            <HierarchyTable
              rows={chainData.hierarchy}
              levelLabel="Chain"
            />
          </div>
        )}
      </div>
    </div>
  );
}
