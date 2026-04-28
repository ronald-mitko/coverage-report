"use client";

import { useQuery } from "@tanstack/react-query";
import type { InsightResponse } from "@/utils/types";

/**
 * React Query hook for fetching AI-generated insights.
 * Sends dashboard data to the /api/insights endpoint for Claude analysis.
 *
 * @param pageType — identifies which page is requesting insights (e.g., "action-items")
 * @param data — the dashboard data to analyze (summary counts, critical items, etc.)
 */
export function useInsights(
  pageType: string,
  data: Record<string, unknown> | null
) {
  // Stable serialization for query key (only the fields that matter)
  const dataKey = data ? JSON.stringify(data) : "";

  return useQuery<InsightResponse>({
    queryKey: ["insights", pageType, dataKey],
    queryFn: async () => {
      const response = await fetch("/api/insights", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageType, data }),
      });
      if (!response.ok) throw new Error("Failed to generate insights");
      return response.json();
    },
    enabled: !!data,
    staleTime: 10 * 60 * 1000, // 10 min — don't refetch while fresh
    gcTime: 15 * 60 * 1000, // 15 min garbage collection
    retry: 1,
  });
}
