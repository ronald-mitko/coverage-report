"use client";

import { useQuery } from "@tanstack/react-query";
import type { DashboardFilters, CoverageHierarchyRow, SummaryQueryRow, TrendRow } from "@/utils/types";

interface CoverageResponse {
  summary: SummaryQueryRow | null;
  hierarchy: CoverageHierarchyRow[];
  trend: TrendRow[];
}

/**
 * React Query hook for fetching coverage data.
 * Automatically caches and deduplicates requests.
 */
export function useCoverageData(level: string, filters: DashboardFilters) {
  const params = new URLSearchParams();
  params.set("level", level);
  if (filters.period) params.set("period", filters.period);
  if (filters.client) params.set("client", filters.client);
  if (filters.artsMasterChain) params.set("artsMasterChain", filters.artsMasterChain);
  if (filters.artsChain) params.set("artsChain", filters.artsChain);
  if (filters.droName) params.set("droName", filters.droName);
  if (filters.romName) params.set("romName", filters.romName);
  if (filters.rsName) params.set("rsName", filters.rsName);
  if (filters.rsmName) params.set("rsmName", filters.rsmName);
  if (filters.team) params.set("team", filters.team);

  return useQuery<CoverageResponse>({
    queryKey: ["coverage", level, filters],
    queryFn: async () => {
      const response = await fetch(`/api/coverage?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch coverage data");
      return response.json();
    },
  });
}
