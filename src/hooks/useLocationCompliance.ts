"use client";

import { useQuery } from "@tanstack/react-query";
import type {
  DashboardFilters,
  LocationComplianceRow,
  LocationViolationYesterdayRow,
} from "@/utils/types";

interface YesterdayResponse {
  rows: LocationViolationYesterdayRow[];
  yesterdayDate: string;
}

interface PeriodResponse {
  rows: LocationComplianceRow[];
  effectivePeriod: string;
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

/** Fetches yesterday's location compliance violations at rep level. */
export function useYesterdayViolations(filters: DashboardFilters) {
  const params = buildParams(filters);
  params.set("view", "yesterday");

  return useQuery<YesterdayResponse>({
    queryKey: ["location-compliance", "yesterday", filters],
    queryFn: async () => {
      const response = await fetch(`/api/location-compliance?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch yesterday violations");
      return response.json();
    },
  });
}

/** Fetches location compliance by period and hierarchy level. */
export function useLocationComplianceByPeriod(
  level: string,
  filters: DashboardFilters
) {
  const params = buildParams(filters);
  params.set("view", "period");
  params.set("level", level);

  return useQuery<PeriodResponse>({
    queryKey: ["location-compliance", "period", level, filters],
    queryFn: async () => {
      const response = await fetch(`/api/location-compliance?${params.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch location compliance data");
      return response.json();
    },
  });
}
