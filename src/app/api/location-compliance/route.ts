import { NextRequest, NextResponse } from "next/server";
import {
  getYesterdayViolations,
  getViolationsByPeriod,
} from "@/queries/location-compliance";
import type { DashboardFilters } from "@/utils/types";

/** In-memory cache: key → { data, timestamp }. TTL = 5 minutes. */
const cache = new Map<string, { data: unknown; ts: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * GET /api/location-compliance?view=yesterday|period&level=DROName&...
 * Returns location compliance violation data.
 *
 * view=yesterday: rep-level violations from yesterday
 * view=period: hierarchy-grouped violations for a given period
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const view = searchParams.get("view") || "yesterday";
    const level = searchParams.get("level") || "DROName";

    const filters: DashboardFilters = {
      period: searchParams.get("period") || undefined,
      droName: searchParams.get("droName") || undefined,
      romName: searchParams.get("romName") || undefined,
      rsName: searchParams.get("rsName") || undefined,
      rsmName: searchParams.get("rsmName") || undefined,
      team: searchParams.get("team") || undefined,
    };

    const cacheKey = JSON.stringify({ type: "location-compliance", view, level, ...filters });
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return NextResponse.json(cached.data);
    }

    let result;
    if (view === "yesterday") {
      result = await getYesterdayViolations(filters);
    } else {
      result = await getViolationsByPeriod(level, filters);
    }

    cache.set(cacheKey, { data: result, ts: Date.now() });
    return NextResponse.json(result);
  } catch (error) {
    console.error("Location Compliance API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch location compliance data", detail: String(error) },
      { status: 500 }
    );
  }
}
