"use client";

import { useSearchParams, useRouter, usePathname } from "next/navigation";
import { useCallback, useMemo } from "react";
import type { DashboardFilters } from "@/utils/types";

/**
 * Hook that syncs filter state with URL search params.
 * Makes filters shareable and bookmarkable.
 */
export function useFilters() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const filters = useMemo<DashboardFilters>(
    () => ({
      period: searchParams.get("period") || undefined,
      client: searchParams.get("client") || undefined,
      artsMasterChain: searchParams.get("artsMasterChain") || undefined,
      artsChain: searchParams.get("artsChain") || undefined,
      droName: searchParams.get("droName") || undefined,
      romName: searchParams.get("romName") || undefined,
      rsName: searchParams.get("rsName") || undefined,
      rsmName: searchParams.get("rsmName") || undefined,
      team: searchParams.get("team") || undefined,
    }),
    [searchParams]
  );

  const setFilter = useCallback(
    (key: keyof DashboardFilters, value: string | undefined) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      router.push(`${pathname}?${params.toString()}`);
    },
    [searchParams, router, pathname]
  );

  const clearFilters = useCallback(() => {
    router.push(pathname);
  }, [router, pathname]);

  return { filters, setFilter, clearFilters };
}
