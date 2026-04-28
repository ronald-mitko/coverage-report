"use client";

import { useQuery } from "@tanstack/react-query";
import type { DashboardFilters, ClientAttentionRow } from "@/utils/types";

interface ClientAttentionResponse {
  rows: ClientAttentionRow[];
  currentPeriod: string;
  previousPeriod: string;
}

/**
 * React Query hook for fetching client attention data.
 * Compares current vs previous period for each client.
 */
export function useClientAttention(filters: DashboardFilters) {
  const params = new URLSearchParams();
  if (filters.period) params.set("period", filters.period);
  if (filters.artsMasterChain) params.set("artsMasterChain", filters.artsMasterChain);
  if (filters.artsChain) params.set("artsChain", filters.artsChain);
  if (filters.droName) params.set("droName", filters.droName);
  if (filters.romName) params.set("romName", filters.romName);
  if (filters.rsName) params.set("rsName", filters.rsName);
  if (filters.rsmName) params.set("rsmName", filters.rsmName);
  if (filters.team) params.set("team", filters.team);

  return useQuery<ClientAttentionResponse>({
    queryKey: ["client-attention", filters],
    queryFn: async () => {
      const response = await fetch(`/api/client-attention?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch client attention data");
      return response.json();
    },
  });
}
