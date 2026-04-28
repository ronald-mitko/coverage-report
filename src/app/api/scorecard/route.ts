import { NextRequest, NextResponse } from "next/server";
import { getScorecardByHierarchy, type ScorecardTimeView } from "@/queries/scorecard";
import type { DashboardFilters } from "@/utils/types";

/** In-memory cache: key → { data, timestamp }. TTL = 5 minutes. */
const cache = new Map<string, { data: unknown; ts: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

const VALID_TIME_VIEWS = new Set(["cycle", "yesterday", "lastweek", "ytd"]);

/**
 * GET /api/scorecard?level=DROName&timeView=cycle&period=202602&droName=...
 * Returns scorecard data grouped by hierarchy level with territory rankings.
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const level = searchParams.get("level") || "DROName";
    const timeViewParam = searchParams.get("timeView") || "cycle";
    const timeView: ScorecardTimeView = VALID_TIME_VIEWS.has(timeViewParam)
      ? (timeViewParam as ScorecardTimeView)
      : "cycle";

    const filters: DashboardFilters = {
      period: searchParams.get("period") || undefined,
      droName: searchParams.get("droName") || undefined,
      romName: searchParams.get("romName") || undefined,
      rsName: searchParams.get("rsName") || undefined,
      rsmName: searchParams.get("rsmName") || undefined,
      team: searchParams.get("team") || undefined,
    };

    const cacheKey = JSON.stringify({ type: "scorecard", level, timeView, ...filters });
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return NextResponse.json(cached.data);
    }

    const result = await getScorecardByHierarchy(level, filters, timeView);

    cache.set(cacheKey, { data: result, ts: Date.now() });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Scorecard API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch scorecard data", detail: String(error) },
      { status: 500 }
    );
  }
}
