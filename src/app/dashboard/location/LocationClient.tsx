"use client";

import { useState, useMemo } from "react";
import {
  useYesterdayViolations,
  useLocationComplianceByPeriod,
} from "@/hooks/useLocationCompliance";
import { useFilters } from "@/hooks/useFilters";
import { FilterBar } from "@/components/layout/FilterBar";
import { LoadingState } from "@/components/layout/LoadingState";
import { formatNumber, formatPct } from "@/utils/formatters";
import type {
  DashboardFilters,
  LocationComplianceRow,
  LocationViolationYesterdayRow,
} from "@/utils/types";

/** Top-level view tabs. */
const VIEW_TABS = [
  { key: "yesterday", label: "Yesterday" },
  { key: "period", label: "By Period" },
] as const;
type ViewTab = (typeof VIEW_TABS)[number]["key"];

/** Hierarchy tabs for the "By Period" view. */
const HIERARCHY_TABS = [
  { key: "DROName", label: "DRO" },
  { key: "ROMName", label: "ROM" },
  { key: "RSName", label: "RS" },
  { key: "RSMName", label: "Rep" },
] as const;
type HierarchyLevel = (typeof HIERARCHY_TABS)[number]["key"];

type YesterdaySortKey =
  | "rsm_name"
  | "total_violations"
  | "start_distance_violations"
  | "finish_distance_violations"
  | "start_location_off"
  | "finish_location_off"
  | "total_valid_calls"
  | "violation_pct";

type PeriodSortKey =
  | "hierarchy_name"
  | "total_violations"
  | "start_distance_violations"
  | "finish_distance_violations"
  | "start_location_off"
  | "finish_location_off"
  | "total_valid_calls"
  | "violation_pct";

type SortDir = "asc" | "desc";

/** Color for violation percentage. */
function violationColor(pct: number): string {
  if (pct >= 10) return "text-adv-orange-3";
  if (pct >= 5) return "text-adv-yellow-3";
  return "text-adv-green-3";
}

/**
 * Location Compliance page component.
 * Two views: Yesterday (rep-level) and By Period (hierarchy drill-down).
 */
export function LocationClient() {
  const { filters, setFilter } = useFilters();

  const [view, setView] = useState<ViewTab>("yesterday");
  const [groupBy, setGroupBy] = useState<HierarchyLevel>("DROName");

  // Yesterday data
  const {
    data: yesterdayData,
    isLoading: yesterdayLoading,
    error: yesterdayError,
  } = useYesterdayViolations(filters);

  // Period data
  const {
    data: periodData,
    isLoading: periodLoading,
    error: periodError,
  } = useLocationComplianceByPeriod(groupBy, filters);

  // Sort state
  const [ySortKey, setYSortKey] = useState<YesterdaySortKey>("total_violations");
  const [ySortDir, setYSortDir] = useState<SortDir>("desc");
  const [pSortKey, setPSortKey] = useState<PeriodSortKey>("total_violations");
  const [pSortDir, setPSortDir] = useState<SortDir>("desc");
  const [search, setSearch] = useState("");

  /** Drill-down map for By Period view. */
  const DRILL_MAP: Record<string, { filterKey: keyof DashboardFilters; nextTab: HierarchyLevel }> = {
    DROName: { filterKey: "droName", nextTab: "ROMName" },
    ROMName: { filterKey: "romName", nextTab: "RSName" },
    RSName: { filterKey: "rsName", nextTab: "RSMName" },
  };
  const canDrill = groupBy in DRILL_MAP;

  // Sorted + filtered yesterday rows
  const sortedYesterday = useMemo(() => {
    if (!yesterdayData?.rows) return [];
    let rows = yesterdayData.rows;
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter(
        (r: LocationViolationYesterdayRow) =>
          r.rsm_name?.toLowerCase().includes(q) ||
          r.rs_name?.toLowerCase().includes(q) ||
          r.rom_name?.toLowerCase().includes(q) ||
          r.dro_name?.toLowerCase().includes(q)
      );
    }
    return [...rows].sort((a: LocationViolationYesterdayRow, b: LocationViolationYesterdayRow) => {
      const aVal = a[ySortKey] ?? 0;
      const bVal = b[ySortKey] ?? 0;
      if (typeof aVal === "string" && typeof bVal === "string") {
        return ySortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return ySortDir === "asc" ? Number(aVal) - Number(bVal) : Number(bVal) - Number(aVal);
    });
  }, [yesterdayData, ySortKey, ySortDir, search]);

  // Sorted + filtered period rows
  const sortedPeriod = useMemo(() => {
    if (!periodData?.rows) return [];
    let rows = periodData.rows;
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter((r: LocationComplianceRow) =>
        r.hierarchy_name?.toLowerCase().includes(q)
      );
    }
    return [...rows].sort((a: LocationComplianceRow, b: LocationComplianceRow) => {
      const aVal = a[pSortKey] ?? 0;
      const bVal = b[pSortKey] ?? 0;
      if (typeof aVal === "string" && typeof bVal === "string") {
        return pSortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return pSortDir === "asc" ? Number(aVal) - Number(bVal) : Number(bVal) - Number(aVal);
    });
  }, [periodData, pSortKey, pSortDir, search]);

  function handleYSort(key: YesterdaySortKey) {
    if (ySortKey === key) {
      setYSortDir(ySortDir === "asc" ? "desc" : "asc");
    } else {
      setYSortKey(key);
      setYSortDir(key === "rsm_name" ? "asc" : "desc");
    }
  }

  function handlePSort(key: PeriodSortKey) {
    if (pSortKey === key) {
      setPSortDir(pSortDir === "asc" ? "desc" : "asc");
    } else {
      setPSortKey(key);
      setPSortDir(key === "hierarchy_name" ? "asc" : "desc");
    }
  }

  function handleDrillDown(name: string) {
    const drill = DRILL_MAP[groupBy];
    if (!drill) return;
    setFilter(drill.filterKey, name);
    setGroupBy(drill.nextTab);
    setSearch("");
  }

  // Summary totals for KPI cards
  const summaryRows = view === "yesterday" ? yesterdayData?.rows : periodData?.rows;
  const summary = useMemo(() => {
    if (!summaryRows || summaryRows.length === 0) {
      return { violations: 0, startDist: 0, finishDist: 0, locOff: 0, totalCalls: 0 };
    }
    return summaryRows.reduce(
      (acc, r) => ({
        violations: acc.violations + (r.total_violations || 0),
        startDist: acc.startDist + (r.start_distance_violations || 0),
        finishDist: acc.finishDist + (r.finish_distance_violations || 0),
        locOff: acc.locOff + (r.start_location_off || 0) + (r.finish_location_off || 0),
        totalCalls: acc.totalCalls + (r.total_valid_calls || 0),
      }),
      { violations: 0, startDist: 0, finishDist: 0, locOff: 0, totalCalls: 0 }
    );
  }, [summaryRows]);

  const isLoading = view === "yesterday" ? yesterdayLoading : periodLoading;
  const error = view === "yesterday" ? yesterdayError : periodError;

  if (error) {
    return (
      <div>
        <FilterBar />
        <div className="bg-adv-orange-1 border border-adv-orange-2 rounded-lg p-6 text-adv-green-4">
          <p className="font-semibold">Failed to load Location Compliance</p>
          <p className="text-sm mt-1 opacity-70">{String(error)}</p>
        </div>
      </div>
    );
  }

  function sortIndicator(active: boolean, dir: SortDir) {
    if (!active) return <span className="ml-1 opacity-30">{"\u2195"}</span>;
    return <span className="ml-1">{dir === "asc" ? "\u2191" : "\u2193"}</span>;
  }

  const thClass =
    "px-3 py-3 font-semibold cursor-pointer select-none hover:bg-adv-green-3/80 transition-colors text-xs uppercase tracking-wider whitespace-nowrap";

  const activeHierarchyTab = HIERARCHY_TABS.find((t) => t.key === groupBy)!;

  return (
    <div>
      <FilterBar />

      {/* View tabs */}
      <div className="flex gap-1 mb-6 bg-adv-green-4/5 p-1 rounded-lg w-fit">
        {VIEW_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => { setView(tab.key); setSearch(""); }}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
              view === tab.key
                ? "bg-adv-green-4 text-cream shadow-sm"
                : "text-adv-green-4/70 hover:text-adv-green-4 hover:bg-adv-green-1/50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Summary KPI cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-cream rounded-xl border border-adv-green-1 shadow-sm overflow-hidden">
          <div className="h-1 bg-adv-orange-3" />
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-adv-green-4/60 mb-1">
              Total Violations
            </p>
            <p className="text-3xl font-bold text-adv-orange-3">
              {formatNumber(summary.violations)}
            </p>
            <p className="text-xs text-adv-green-4/50 mt-1">
              {summary.totalCalls > 0
                ? `${((summary.violations / summary.totalCalls) * 100).toFixed(1)}% of ${formatNumber(summary.totalCalls)} calls`
                : "No calls"}
            </p>
          </div>
        </div>
        <div className="bg-cream rounded-xl border border-adv-green-1 shadow-sm overflow-hidden">
          <div className="h-1 bg-adv-orange-2" />
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-adv-green-4/60 mb-1">
              Start Distance
            </p>
            <p className="text-3xl font-bold text-adv-orange-2">
              {formatNumber(summary.startDist)}
            </p>
            <p className="text-xs text-adv-green-4/50 mt-1">
              Started 3+ mi from store
            </p>
          </div>
        </div>
        <div className="bg-cream rounded-xl border border-adv-green-1 shadow-sm overflow-hidden">
          <div className="h-1 bg-adv-orange-2" />
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-adv-green-4/60 mb-1">
              Finish Distance
            </p>
            <p className="text-3xl font-bold text-adv-orange-2">
              {formatNumber(summary.finishDist)}
            </p>
            <p className="text-xs text-adv-green-4/50 mt-1">
              Finished 3+ mi from store
            </p>
          </div>
        </div>
        <div className="bg-cream rounded-xl border border-adv-green-1 shadow-sm overflow-hidden">
          <div className="h-1 bg-adv-yellow-3" />
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-adv-green-4/60 mb-1">
              Location Svc Off
            </p>
            <p className="text-3xl font-bold text-adv-yellow-3">
              {formatNumber(summary.locOff)}
            </p>
            <p className="text-xs text-adv-green-4/50 mt-1">
              Location services unavailable
            </p>
          </div>
        </div>
      </div>

      {isLoading && <LoadingState message="Loading location compliance data..." />}

      {!isLoading && view === "yesterday" && (
        <YesterdayTable
          rows={sortedYesterday}
          totalRows={yesterdayData?.rows?.length || 0}
          yesterdayDate={yesterdayData?.yesterdayDate || ""}
          sortKey={ySortKey}
          sortDir={ySortDir}
          onSort={handleYSort}
          search={search}
          onSearch={setSearch}
          thClass={thClass}
          sortIndicator={sortIndicator}
        />
      )}

      {!isLoading && view === "period" && (
        <>
          {/* Hierarchy sub-tabs */}
          <div className="flex gap-1 mb-4 bg-adv-green-4/5 p-1 rounded-lg w-fit">
            {HIERARCHY_TABS.map((tab) => (
              <button
                key={tab.key}
                onClick={() => { setGroupBy(tab.key); setSearch(""); }}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  groupBy === tab.key
                    ? "bg-adv-green-4 text-cream shadow-sm"
                    : "text-adv-green-4/70 hover:text-adv-green-4 hover:bg-adv-green-1/50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <PeriodTable
            rows={sortedPeriod}
            totalRows={periodData?.rows?.length || 0}
            label={activeHierarchyTab.label}
            sortKey={pSortKey}
            sortDir={pSortDir}
            onSort={handlePSort}
            search={search}
            onSearch={setSearch}
            canDrill={canDrill}
            onDrill={handleDrillDown}
            thClass={thClass}
            sortIndicator={sortIndicator}
          />
        </>
      )}
    </div>
  );
}

/* ── Yesterday Table ────────────────────────────────────────────── */

function YesterdayTable({
  rows,
  totalRows,
  yesterdayDate,
  sortKey,
  sortDir,
  onSort,
  search,
  onSearch,
  thClass,
  sortIndicator,
}: {
  rows: LocationViolationYesterdayRow[];
  totalRows: number;
  yesterdayDate: string;
  sortKey: YesterdaySortKey;
  sortDir: SortDir;
  onSort: (key: YesterdaySortKey) => void;
  search: string;
  onSearch: (val: string) => void;
  thClass: string;
  sortIndicator: (active: boolean, dir: SortDir) => React.ReactNode;
}) {
  return (
    <div className="bg-cream border border-adv-green-1 rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-adv-green-1">
        <h2 className="text-lg font-semibold text-adv-green-4">
          Yesterday&apos;s Violations
          {yesterdayDate && (
            <span className="text-sm font-normal text-adv-green-4/60 ml-2">
              {yesterdayDate}
            </span>
          )}
        </h2>
        <p className="text-xs text-adv-green-4 opacity-60 mt-0.5">
          Reps with at least one location compliance violation
        </p>
      </div>

      <div className="px-4 py-3 border-b border-adv-green-1">
        <input
          type="text"
          placeholder="Search reps..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          className="w-full max-w-xs bg-cream border border-adv-green-1 rounded-lg px-3 py-1.5 text-sm text-adv-green-4 placeholder:text-adv-green-4/40 focus:outline-none focus:ring-2 focus:ring-adv-green-2 focus:border-transparent"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-adv-green-4 text-cream border-b-[3px] border-adv-green-2">
              <th className={`text-left ${thClass}`} onClick={() => onSort("rsm_name")}>
                Rep {sortIndicator(sortKey === "rsm_name", sortDir)}
              </th>
              <th className={`text-left ${thClass} text-xs`}>RS</th>
              <th className={`text-left ${thClass} text-xs`}>ROM</th>
              <th className={`text-left ${thClass} text-xs`}>DRO</th>
              <th className={`text-right ${thClass}`} onClick={() => onSort("total_violations")}>
                Violations {sortIndicator(sortKey === "total_violations", sortDir)}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => onSort("start_distance_violations")}>
                Start Dist {sortIndicator(sortKey === "start_distance_violations", sortDir)}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => onSort("finish_distance_violations")}>
                Finish Dist {sortIndicator(sortKey === "finish_distance_violations", sortDir)}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => onSort("start_location_off")}>
                Loc Off (S) {sortIndicator(sortKey === "start_location_off", sortDir)}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => onSort("finish_location_off")}>
                Loc Off (F) {sortIndicator(sortKey === "finish_location_off", sortDir)}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => onSort("total_valid_calls")}>
                Total Calls {sortIndicator(sortKey === "total_valid_calls", sortDir)}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => onSort("violation_pct")}>
                Violation % {sortIndicator(sortKey === "violation_pct", sortDir)}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={`${row.rsm_name}-${row.rs_name}`}
                className={`border-b border-adv-green-1 transition-colors ${
                  idx % 2 === 0 ? "bg-cream" : "bg-adv-green-1/10"
                } hover:bg-adv-green-1/30`}
              >
                <td className="px-3 py-3 font-medium whitespace-nowrap">{row.rsm_name}</td>
                <td className="px-3 py-3 text-xs text-adv-green-4/70 whitespace-nowrap">{row.rs_name}</td>
                <td className="px-3 py-3 text-xs text-adv-green-4/70 whitespace-nowrap">{row.rom_name}</td>
                <td className="px-3 py-3 text-xs text-adv-green-4/70 whitespace-nowrap">{row.dro_name}</td>
                <td className="text-right px-3 py-3 tabular-nums font-semibold text-adv-orange-3">
                  {formatNumber(row.total_violations)}
                </td>
                <td className="text-right px-3 py-3 tabular-nums">{formatNumber(row.start_distance_violations)}</td>
                <td className="text-right px-3 py-3 tabular-nums">{formatNumber(row.finish_distance_violations)}</td>
                <td className="text-right px-3 py-3 tabular-nums">{formatNumber(row.start_location_off)}</td>
                <td className="text-right px-3 py-3 tabular-nums">{formatNumber(row.finish_location_off)}</td>
                <td className="text-right px-3 py-3 tabular-nums">{formatNumber(row.total_valid_calls)}</td>
                <td className={`text-right px-3 py-3 tabular-nums font-semibold ${violationColor(row.violation_pct)}`}>
                  {formatPct(row.violation_pct)}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={11} className="px-4 py-8 text-center text-adv-green-4 opacity-50">
                  {search
                    ? `No results matching "${search}"`
                    : "No violations found for yesterday."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-2 text-xs text-adv-green-4 opacity-50 border-t border-adv-green-1">
        {rows.length} of {totalRows} rep(s) with violations
      </div>
    </div>
  );
}

/* ── By Period Table ────────────────────────────────────────────── */

function PeriodTable({
  rows,
  totalRows,
  label,
  sortKey,
  sortDir,
  onSort,
  search,
  onSearch,
  canDrill,
  onDrill,
  thClass,
  sortIndicator,
}: {
  rows: LocationComplianceRow[];
  totalRows: number;
  label: string;
  sortKey: PeriodSortKey;
  sortDir: SortDir;
  onSort: (key: PeriodSortKey) => void;
  search: string;
  onSearch: (val: string) => void;
  canDrill: boolean;
  onDrill: (name: string) => void;
  thClass: string;
  sortIndicator: (active: boolean, dir: SortDir) => React.ReactNode;
}) {
  return (
    <div className="bg-cream border border-adv-green-1 rounded-lg overflow-hidden">
      <div className="px-4 py-3 border-b border-adv-green-1">
        <h2 className="text-lg font-semibold text-adv-green-4">
          Violations by {label}
        </h2>
        <p className="text-xs text-adv-green-4 opacity-60 mt-0.5">
          Current period — grouped by {label}
        </p>
      </div>

      <div className="px-4 py-3 border-b border-adv-green-1">
        <input
          type="text"
          placeholder={`Search ${label.toLowerCase()}s...`}
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          className="w-full max-w-xs bg-cream border border-adv-green-1 rounded-lg px-3 py-1.5 text-sm text-adv-green-4 placeholder:text-adv-green-4/40 focus:outline-none focus:ring-2 focus:ring-adv-green-2 focus:border-transparent"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-adv-green-4 text-cream border-b-[3px] border-adv-green-2">
              <th className={`text-left ${thClass}`} onClick={() => onSort("hierarchy_name")}>
                {label} {sortIndicator(sortKey === "hierarchy_name", sortDir)}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => onSort("total_violations")}>
                Violations {sortIndicator(sortKey === "total_violations", sortDir)}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => onSort("start_distance_violations")}>
                Start Dist {sortIndicator(sortKey === "start_distance_violations", sortDir)}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => onSort("finish_distance_violations")}>
                Finish Dist {sortIndicator(sortKey === "finish_distance_violations", sortDir)}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => onSort("start_location_off")}>
                Loc Off (S) {sortIndicator(sortKey === "start_location_off", sortDir)}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => onSort("finish_location_off")}>
                Loc Off (F) {sortIndicator(sortKey === "finish_location_off", sortDir)}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => onSort("total_valid_calls")}>
                Total Calls {sortIndicator(sortKey === "total_valid_calls", sortDir)}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => onSort("violation_pct")}>
                Violation % {sortIndicator(sortKey === "violation_pct", sortDir)}
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr
                key={row.hierarchy_name}
                onClick={canDrill ? () => onDrill(row.hierarchy_name) : undefined}
                className={`border-b border-adv-green-1 transition-colors ${
                  idx % 2 === 0 ? "bg-cream" : "bg-adv-green-1/10"
                } hover:bg-adv-green-1/30${canDrill ? " cursor-pointer" : ""}`}
              >
                <td className="px-3 py-3 font-medium whitespace-nowrap">
                  {canDrill && <span className="mr-2 text-xs text-adv-green-2">&#9654;</span>}
                  {row.hierarchy_name}
                </td>
                <td className="text-right px-3 py-3 tabular-nums font-semibold text-adv-orange-3">
                  {formatNumber(row.total_violations)}
                </td>
                <td className="text-right px-3 py-3 tabular-nums">{formatNumber(row.start_distance_violations)}</td>
                <td className="text-right px-3 py-3 tabular-nums">{formatNumber(row.finish_distance_violations)}</td>
                <td className="text-right px-3 py-3 tabular-nums">{formatNumber(row.start_location_off)}</td>
                <td className="text-right px-3 py-3 tabular-nums">{formatNumber(row.finish_location_off)}</td>
                <td className="text-right px-3 py-3 tabular-nums">{formatNumber(row.total_valid_calls)}</td>
                <td className={`text-right px-3 py-3 tabular-nums font-semibold ${violationColor(row.violation_pct)}`}>
                  {formatPct(row.violation_pct)}
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-adv-green-4 opacity-50">
                  {search
                    ? `No results matching "${search}"`
                    : "No violations found for this period."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="px-4 py-2 text-xs text-adv-green-4 opacity-50 border-t border-adv-green-1">
        {rows.length} of {totalRows} {label.toLowerCase()}(s)
      </div>
    </div>
  );
}
