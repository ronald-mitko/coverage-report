import { NextRequest, NextResponse } from "next/server";
import { getCoverageByHierarchy, getOverallSummary, getCoverageTrend } from "@/queries/coverage";
import type { DashboardFilters } from "@/utils/types";

/** In-memory cache: key → { data, timestamp }. TTL = 5 minutes. */
const cache = new Map<string, { data: unknown; ts: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

function getCacheKey(level: string, filters: DashboardFilters): string {
  return JSON.stringify({ level, ...filters });
}

/**
 * GET /api/coverage?level=DROName&period=202602&client=Philips...
 * Returns summary KPIs and hierarchy breakdown for the given level and filters.
 * Results are cached server-side for 5 minutes.
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const level = searchParams.get("level") || "DROName";

    const filters: DashboardFilters = {
      period: searchParams.get("period") || undefined,
      client: searchParams.get("client") || undefined,
      artsMasterChain: searchParams.get("artsMasterChain") || undefined,
      artsChain: searchParams.get("artsChain") || undefined,
      droName: searchParams.get("droName") || undefined,
      romName: searchParams.get("romName") || undefined,
      rsName: searchParams.get("rsName") || undefined,
      rsmName: searchParams.get("rsmName") || undefined,
      team: searchParams.get("team") || undefined,
    };

    // Check cache first
    const cacheKey = getCacheKey(level, filters);
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return NextResponse.json(cached.data);
    }

    const [summaryResult, hierarchyResult, trendResult] = await Promise.all([
      getOverallSummary(filters),
      getCoverageByHierarchy(level, filters),
      getCoverageTrend(filters),
    ]);

    const responseData = {
      summary: summaryResult.rows[0] || null,
      hierarchy: hierarchyResult.rows,
      trend: trendResult,
      effectivePeriod: hierarchyResult.effectivePeriod,
    };

    // Store in cache
    cache.set(cacheKey, { data: responseData, ts: Date.now() });

    return NextResponse.json(responseData);
  } catch (error) {
    console.error("Coverage API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch coverage data", detail: String(error) },
      { status: 500 }
    );
  }
}
