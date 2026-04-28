"use client";

import { useQuery } from "@tanstack/react-query";
import type { DashboardFilters, ScorecardRow } from "@/utils/types";
import type { ScorecardTimeView } from "@/queries/scorecard";

interface ScorecardResponse {
  rows: ScorecardRow[];
  effectivePeriod: string;
  timeView: ScorecardTimeView;
}

/** Builds URL search params from filters. */
function buildParams(filters: DashboardFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.droName) params.set("droName", filters.droName);
  if (filters.romName) params.set("romName", filters.romName);
  if (filters.rsName) params.set("rsName", filters.rsName);
  if (filters.rsmName) params.set("rsmName", filters.rsmName);
  if (filters.team) params.set("team", filters.team);
  if (filters.period) params.set("period", filters.period);
  return params;
}

/** Fetches scorecard data by hierarchy level and time view. */
export function useScorecardData(
  level: string,
  filters: DashboardFilters,
  timeView: ScorecardTimeView = "cycle"
) {
  const params = buildParams(filters);
  params.set("level", level);
  params.set("timeView", timeView);

  return useQuery<ScorecardResponse>({
    queryKey: ["scorecard", level, timeView, filters],
    queryFn: async () => {
      const response = await fetch(`/api/scorecard?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch scorecard data");
      return response.json();
    },
  });
}
