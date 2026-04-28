import { NextResponse } from "next/server";
import {
  getTableSchema,
  listAllTables,
  sampleRows,
} from "@/queries/schema-exploration";

/**
 * GET /api/schema
 * Dev-only endpoint to inspect all 3 table schemas and sample rows.
 * Use this to confirm column names, data types, and join keys.
 */
export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      { error: "Not available in production" },
      { status: 403 }
    );
  }

  try {
    const [tables, mccSchema, wmSchema, slSchema, calendarSchema, coverageSchema, merchRollupSchema] = await Promise.all([
      listAllTables(),
      getTableSchema("vw_MCC_Call_Summary_Claude"),
      getTableSchema("vw_MCC_Call_Summary_WM"),
      getTableSchema("vw_SL_Combined_Claude_Coverage"),
      getTableSchema("dim_SynCalendarDates"),
      getTableSchema("fact_COVERAGE"),
      getTableSchema("vw_Coverage_Distribution_MerchRollup"),
    ]);

    const [mccSample, wmSample, slSample, calendarSample, coverageSample, merchRollupSample] = await Promise.all([
      sampleRows("vw_MCC_Call_Summary_Claude", 3),
      sampleRows("vw_MCC_Call_Summary_WM", 3),
      sampleRows("vw_SL_Combined_Claude_Coverage", 3),
      sampleRows("dim_SynCalendarDates", 3),
      sampleRows("fact_COVERAGE", 3),
      sampleRows("vw_Coverage_Distribution_MerchRollup", 3),
    ]);

    return NextResponse.json({
      tables,
      schemas: {
        vw_MCC_Call_Summary_Claude: mccSchema,
        vw_MCC_Call_Summary_WM: wmSchema,
        vw_SL_Combined_Claude_Coverage: slSchema,
        dim_SynCalendarDates: calendarSchema,
        fact_COVERAGE: coverageSchema,
        vw_Coverage_Distribution_MerchRollup: merchRollupSchema,
      },
      samples: {
        vw_MCC_Call_Summary_Claude: mccSample,
        vw_MCC_Call_Summary_WM: wmSample,
        vw_SL_Combined_Claude_Coverage: slSample,
        dim_SynCalendarDates: calendarSample,
        fact_COVERAGE: coverageSample,
        vw_Coverage_Distribution_MerchRollup: merchRollupSample,
      },
    });
  } catch (error) {
    console.error("Schema exploration error:", error);
    return NextResponse.json(
      { error: String(error) },
      { status: 500 }
    );
  }
}
