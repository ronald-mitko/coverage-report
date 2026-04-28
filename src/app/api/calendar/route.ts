import { NextResponse } from "next/server";
import { getCurrentCycle } from "@/queries/calendar";

/** In-memory cache. TTL = 30 minutes (cycle data changes infrequently). */
let cached: { data: unknown; ts: number } | null = null;
const CACHE_TTL_MS = 30 * 60 * 1000;

/**
 * GET /api/calendar
 * Returns the current cycle info (cycle number, start/end, days remaining, % elapsed).
 */
export async function GET() {
  try {
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      return NextResponse.json(cached.data);
    }

    const rows = await getCurrentCycle();
    const row = rows[0] as Record<string, unknown> | undefined;

    if (!row) {
      return NextResponse.json({ error: "No cycle data for today" }, { status: 404 });
    }

    const result = {
      period: row.Period,
      cycleNumber: row.CycleNumber,
      startOfCycle: row.StartOfCycle,
      endOfCycle: row.EndOfCycle,
      weekOfCycle: row.WeekOfCycle,
      weeksInCycle: row.WeeksInCycle,
      daysRemaining: row.DaysRemainingInCycle,
      daysInCycle: row.DaysInCycle_Syndicated,
      pctElapsed: row.pct_elapsed,
    };

    cached = { data: result, ts: Date.now() };

    return NextResponse.json(result);
  } catch (error) {
    console.error("Calendar API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch calendar data", detail: String(error) },
      { status: 500 }
    );
  }
}
