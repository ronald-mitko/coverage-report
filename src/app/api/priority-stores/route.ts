import { NextRequest, NextResponse } from "next/server";
import { getPriorityStores } from "@/queries/coverage";
import type { DashboardFilters } from "@/utils/types";

/** In-memory cache: key → { data, timestamp }. TTL = 5 minutes. */
const cache = new Map<string, { data: unknown; ts: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * GET /api/priority-stores?rsmName=...&period=...
 * Returns store-level priority list for active projects,
 * sorted by revenue remaining (highest opportunity first).
 */
export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;

    const filters: DashboardFilters = {
      period: searchParams.get("period") || undefined,
      artsMasterChain: searchParams.get("artsMasterChain") || undefined,
      artsChain: searchParams.get("artsChain") || undefined,
      droName: searchParams.get("droName") || undefined,
      romName: searchParams.get("romName") || undefined,
      rsName: searchParams.get("rsName") || undefined,
      rsmName: searchParams.get("rsmName") || undefined,
      client: searchParams.get("client") || undefined,
      team: searchParams.get("team") || undefined,
    };

    const cacheKey = JSON.stringify({ type: "priority-stores", ...filters });
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return NextResponse.json(cached.data);
    }

    const result = await getPriorityStores(filters);

    cache.set(cacheKey, { data: result, ts: Date.now() });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Priority Stores API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch priority stores", detail: String(error) },
      { status: 500 }
    );
  }
}
