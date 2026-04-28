import { NextRequest, NextResponse } from "next/server";
import { getAvailablePeriods } from "@/queries/calendar";
import {
  getDistinctClients,
  getDistinctMasterChains,
  getDistinctChains,
  getDistinctDROs,
  getDistinctROMs,
  getDistinctRSs,
  getDistinctTeams,
} from "@/queries/hierarchy";

/**
 * GET /api/filters?type=periods|clients|masterChains|chains|dros|roms|rss|teams
 * Returns distinct filter values for dropdown menus.
 * Optional &parent= filters child values (e.g. ROMs under a DRO).
 * Optional &parent2= for second-level filtering (e.g. RSs under a ROM).
 */
export async function GET(request: NextRequest) {
  try {
    const type = request.nextUrl.searchParams.get("type");
    const parent = request.nextUrl.searchParams.get("parent") || undefined;
    const parent2 = request.nextUrl.searchParams.get("parent2") || undefined;

    switch (type) {
      case "periods":
        return NextResponse.json(await getAvailablePeriods());
      case "clients": {
        const team = request.nextUrl.searchParams.get("team") || undefined;
        return NextResponse.json(await getDistinctClients(team));
      }
      case "masterChains":
        return NextResponse.json(await getDistinctMasterChains());
      case "chains":
        return NextResponse.json(await getDistinctChains(parent));
      case "dros":
        return NextResponse.json(await getDistinctDROs());
      case "roms":
        return NextResponse.json(await getDistinctROMs(parent));
      case "rss":
        return NextResponse.json(await getDistinctRSs(parent, parent2));
      case "teams":
        return NextResponse.json(await getDistinctTeams());
      default:
        return NextResponse.json(
          { error: "Invalid filter type" },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Filters API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch filter options" },
      { status: 500 }
    );
  }
}
