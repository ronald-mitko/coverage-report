"use client";

import { useQuery } from "@tanstack/react-query";
import type { DashboardFilters, ActionItemRow } from "@/utils/types";

interface ActionItemsResponse {
  rows: ActionItemRow[];
  currentPeriod: string;
}

/**
 * React Query hook for fetching action items.
 * Compares coverage % against % of project timeline elapsed.
 *
 * @param groupBy — column to group by: Client, DROName, ROMName, RSName, RSMName
 */
export function useActionItems(filters: DashboardFilters, groupBy = "Client") {
  const params = new URLSearchParams();
  params.set("groupBy", groupBy);
  if (filters.period) params.set("period", filters.period);
  if (filters.artsMasterChain) params.set("artsMasterChain", filters.artsMasterChain);
  if (filters.artsChain) params.set("artsChain", filters.artsChain);
  if (filters.droName) params.set("droName", filters.droName);
  if (filters.romName) params.set("romName", filters.romName);
  if (filters.rsName) params.set("rsName", filters.rsName);
  if (filters.rsmName) params.set("rsmName", filters.rsmName);
  if (filters.team) params.set("team", filters.team);

  return useQuery<ActionItemsResponse>({
    queryKey: ["action-items", groupBy, filters],
    queryFn: async () => {
      const response = await fetch(`/api/action-items?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch action items data");
      return response.json();
    },
  });
}
