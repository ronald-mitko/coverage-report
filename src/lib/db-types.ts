/**
 * Row shape from dbo.vw_MCC_Call_Summary.
 * Confirmed from live schema exploration 2026-02-19.
 *
 * NOTE: Hierarchy (DRO/ROM/RS/RSM) and chain info are NOT in this table.
 * They come from SL_Combined via JOIN on Period + StoreID + Team.
 */
export interface MccCallSummaryRow {
  Period: number; // bigint, e.g. 202602
  Team: string;
  Client: string;
  StoreID: number; // bigint
  "Chain Id": string;
  "Client Frequency": number; // bigint
  "Client Time": number | null; // float, nullable
  Comment: string;
  "Revenue Type": string;
  "Master Client ID": string;
  "Time Frame": string;
  "Start Date": Date;
  "End Date": Date;
  "Exclude From Report": string;
  "Period Text": string;
  "Coverage Type": string;
  "$ Rate per Visit": number | null; // float, CAN BE NULL
  TeamID: number; // int
  Total_Valid_Calls: number; // decimal
  Name: string;
  ID: number | null;
}

/**
 * Row shape from dbo.SL_Combined.
 * Contains hierarchy (DRO/ROM/RS/RSM), store details, and chain info.
 * Confirmed from live schema exploration 2026-02-19.
 *
 * JOIN to MCC on: CAST(MCC.Period AS VARCHAR) = SL.Period
 *                 AND CAST(MCC.StoreID AS VARCHAR) = SL.StoreId
 *                 AND MCC.Team = SL.Team
 */
export interface SlCombinedRow {
  Period: string; // varchar (MCC Period is bigint — needs CAST for join)
  Team: string;
  DownloadDate: string;
  StoreId: string; // varchar (MCC StoreID is bigint — needs CAST for join)
  TDLinxNo: string;
  StoreNumber: string;
  StoreName: string;
  Address: string;
  City: string;
  State: string;
  ZipCode: string;
  Longitude: string;
  Latitude: string;
  StoreFormat: string;
  StatusText: string;
  StoreArtsChainId: string;
  ArtsChainName: string; // CLAUDE.md calls this "ArtsChain"
  ArtsSubMasterChainName: string;
  ArtsMasterChainName: string; // CLAUDE.md calls this "ArtsMasterChain"
  StorePriority: string;
  StoreFrequency: string;
  StoreCallTime: string;
  DROId: string;
  DROName: string;
  ROMId: string;
  ROMName: string;
  RSId: string;
  RSName: string;
  RSMId: string;
  RSMName: string;
  TotalTimeMins: string;
}

/**
 * Row shape from dbo.dim_SynCalendarDates.
 * Maps dates to reporting periods and cycle boundaries.
 * Confirmed from live schema exploration 2026-02-19.
 */
export interface CalendarDateRow {
  TransDate: Date;
  Year: number;
  Month: number;
  Quarter: number;
  Day: number;
  MonthName: string;
  MonthNameShort: string;
  "Year-Qtr": string;
  "Year-Month": number; // bigint, e.g. 202402
  StartOfCycle: Date;
  EndOfCycle: Date;
  CycleNumber: number;
  WeeksInCycle: number;
  WeekOfCycle: number;
  YearOfCycle: number;
  NextCycleNum: number;
  PrevCycleNum: number;
  Period: number; // bigint — maps to MCC.Period
  DaysRemainingInCycle: number;
  DaysInCycle_Syndicated: number;
  "Perc_Elapsed-Syndicated": number; // float 0-1
}

/** Hierarchy levels used throughout the app. */
export type HierarchyLevel = "DRO" | "ROM" | "RS" | "RSM";

/**
 * JOIN REFERENCE:
 *
 * vw_MCC_Call_Summary → SL_Combined:
 *   CAST(mcc.Period AS VARCHAR(20)) = sl.Period
 *   AND CAST(mcc.StoreID AS VARCHAR(20)) = sl.StoreId
 *   AND mcc.Team = sl.Team
 *
 * vw_MCC_Call_Summary → dim_SynCalendarDates:
 *   mcc.Period = cal.Period  (both bigint)
 *
 * IMPORTANT: $ Rate per Visit can be NULL. Use COALESCE(mcc.[$ Rate per Visit], 0).
 */
