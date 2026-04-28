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
 * Client-side ROM View.
 * Shows RS breakdown under selected DRO (or all ROMs).
 * Clicking a ROM row drills down to the RS view.
 */
export function RomClient() {
  const router = useRouter();
  const { filters, setFilter } = useFilters();

  const { data: romData, isLoading: romLoading, error: romError } =
    useCoverageData("ROMName", filters);

  const { data: rsData, isLoading: rsLoading } =
    useCoverageData("RSName", filters);

  function handleDrillDown(romName: string) {
    const params = new URLSearchParams();
    params.set("romName", romName);
    if (filters.period) params.set("period", filters.period);
    if (filters.client) params.set("client", filters.client);
    if (filters.artsMasterChain) params.set("artsMasterChain", filters.artsMasterChain);
    if (filters.droName) params.set("droName", filters.droName);
    router.push(`/dashboard/rs?${params.toString()}`);
  }

  const isLoading = romLoading || rsLoading;
  const error = romError;

  if (error) {
    return (
      <div className="bg-adv-orange-1 border border-adv-orange-2 rounded-lg p-6 text-adv-green-4">
        <p className="font-semibold">Failed to load ROM data</p>
        <p className="text-sm mt-1 opacity-70">{String(error)}</p>
      </div>
    );
  }

  if (isLoading || !romData) {
    return <LoadingState message="Loading ROM data..." />;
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

      <KpiGrid summary={romData.summary || defaultSummary} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
        <CoverageDonutChart summary={romData.summary || defaultSummary} />
        <TrendLineChart trend={romData.trend || []} />
        <HierarchyBarChart rows={romData.hierarchy} levelLabel="ROM" onBarClick={(name) => setFilter("romName", name)} />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <RevenueTrendChart trend={romData.trend || []} />
        <CallsTrendChart trend={romData.trend || []} />
        <ClientCountTrendChart trend={romData.trend || []} />
      </div>

      <div className="space-y-6">
        {/* ROM table */}
        <div className="bg-cream border border-adv-green-1 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-adv-green-1">
            <h2 className="text-lg font-semibold text-adv-green-4">
              {filters.droName
                ? `ROMs under ${filters.droName}`
                : "All ROMs"}
            </h2>
            <p className="text-xs text-adv-green-4 opacity-60 mt-0.5">
              Click a row to drill down to RS breakdown
            </p>
          </div>
          <HierarchyTable
            rows={romData.hierarchy}
            levelLabel="ROM"
            childLevel="RS"
            onDrillDown={handleDrillDown}
          />
        </div>

        {/* RS breakdown (secondary table) */}
        {rsData && rsData.hierarchy.length > 0 && (
          <div className="bg-cream border border-adv-green-1 rounded-lg overflow-hidden">
            <div className="px-4 py-3 border-b border-adv-green-1">
              <h2 className="text-lg font-semibold text-adv-green-4">
                RS Breakdown
              </h2>
              <p className="text-xs text-adv-green-4 opacity-60 mt-0.5">
                Regional Supervisor performance across selected ROMs
              </p>
            </div>
            <HierarchyTable
              rows={rsData.hierarchy}
              levelLabel="RS"
              childLevel="Rep"
            />
          </div>
        )}
      </div>
    </div>
  );
}
