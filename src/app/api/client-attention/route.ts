import { NextRequest, NextResponse } from "next/server";
import { getClientAttention } from "@/queries/coverage";
import type { DashboardFilters } from "@/utils/types";

/** In-memory cache: key → { data, timestamp }. TTL = 5 minutes. */
const cache = new Map<string, { data: unknown; ts: number }>();
const CACHE_TTL_MS = 5 * 60 * 1000;

/**
 * GET /api/client-attention?period=202602&droName=...
 * Returns period-over-period client comparison sorted by biggest revenue drop.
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
      team: searchParams.get("team") || undefined,
    };

    const cacheKey = JSON.stringify({ type: "attention", ...filters });
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return NextResponse.json(cached.data);
    }

    const result = await getClientAttention(filters);

    cache.set(cacheKey, { data: result, ts: Date.now() });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Client Attention API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch client attention data", detail: String(error) },
      { status: 500 }
    );
  }
}
