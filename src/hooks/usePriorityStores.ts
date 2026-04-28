"use client";

import { useQuery } from "@tanstack/react-query";
import type { DashboardFilters, PriorityStore } from "@/utils/types";

interface PriorityStoresResponse {
  stores: PriorityStore[];
  currentPeriod: string;
}

/**
 * React Query hook for fetching the priority store list.
 * Returns active-project stores sorted by revenue remaining (desc).
 */
export function usePriorityStores(filters: DashboardFilters) {
  const params = new URLSearchParams();
  if (filters.period) params.set("period", filters.period);
  if (filters.artsMasterChain) params.set("artsMasterChain", filters.artsMasterChain);
  if (filters.artsChain) params.set("artsChain", filters.artsChain);
  if (filters.droName) params.set("droName", filters.droName);
  if (filters.romName) params.set("romName", filters.romName);
  if (filters.rsName) params.set("rsName", filters.rsName);
  if (filters.rsmName) params.set("rsmName", filters.rsmName);
  if (filters.client) params.set("client", filters.client);
  if (filters.team) params.set("team", filters.team);

  return useQuery<PriorityStoresResponse>({
    queryKey: ["priority-stores", filters],
    queryFn: async () => {
      const response = await fetch(`/api/priority-stores?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch priority stores");
      return response.json();
    },
    enabled: !!filters.rsmName,
  });
}
