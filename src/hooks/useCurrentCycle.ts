"use client";

import { useQuery } from "@tanstack/react-query";
import type { CycleInfo } from "@/utils/types";

/**
 * React Query hook for fetching the current cycle info.
 * Returns cycle boundaries, progress, and days remaining.
 */
export function useCurrentCycle() {
  return useQuery<CycleInfo>({
    queryKey: ["current-cycle"],
    queryFn: async () => {
      const response = await fetch("/api/calendar");
      if (!response.ok) throw new Error("Failed to fetch cycle data");
      return response.json();
    },
    staleTime: 30 * 60 * 1000, // 30 min — cycle data doesn't change often
  });
}
