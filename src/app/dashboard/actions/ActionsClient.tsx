"use client";

import { useState, useMemo } from "react";
import { useActionItems } from "@/hooks/useActionItems";
import { useFilters } from "@/hooks/useFilters";
import { FilterBar } from "@/components/layout/FilterBar";
import { LoadingState } from "@/components/layout/LoadingState";
import { formatUSD, formatNumber, formatPct } from "@/utils/formatters";
import { useInsights } from "@/hooks/useInsights";
import { InsightsPanel } from "@/components/insights/InsightsPanel";
import type { ActionItemRow, DashboardFilters } from "@/utils/types";

/** Available grouping tabs. */
const TABS = [
  { key: "Client", label: "Client" },
  { key: "DROName", label: "DRO" },
  { key: "ROMName", label: "ROM" },
  { key: "RSName", label: "RS" },
  { key: "RSMName", label: "Rep" },
] as const;
type GroupBy = (typeof TABS)[number]["key"];

type SortKey =
  | "name"
  | "pace_pct"
  | "coverage_pct"
  | "days_elapsed_pct"
  | "calls_remaining"
  | "revenue_remaining"
  | "days_remaining";
type SortDir = "asc" | "desc";

/** Severity badge with appropriate color. */
function SeverityBadge({ severity }: { severity: string }) {
  const config: Record<string, { label: string; bg: string; text: string }> = {
    critical: { label: "Critical", bg: "bg-adv-orange-3", text: "text-white" },
    warning: { label: "Warning", bg: "bg-adv-yellow-3", text: "text-adv-green-4" },
    on_track: { label: "On Track", bg: "bg-adv-green-2", text: "text-adv-green-4" },
    ahead: { label: "On Track", bg: "bg-adv-green-2", text: "text-adv-green-4" },
  };
  const c = config[severity] || config.on_track;
  return (
    <span className={`inline-block whitespace-nowrap px-2.5 py-1 rounded-full text-xs font-semibold ${c.bg} ${c.text}`}>
      {c.label}
    </span>
  );
}

/** Formats a date string (YYYY-MM-DD) to a readable label (Feb 20). */
function formatDateShort(dateStr: string): string {
  if (!dateStr) return "\u2014";
  const d = new Date(dateStr + "T00:00:00");
  if (isNaN(d.getTime())) return dateStr;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

/**
 * Action Items page component.
 * Shows pace-based alerts comparing coverage % against project timeline %.
 * Supports grouping by Client, DRO, ROM, RS, or Rep.
 */
export function ActionsClient() {
  const { filters, setFilter } = useFilters();

  const [groupBy, setGroupBy] = useState<GroupBy>("Client");

  /** Drill-down map: which filter to set and which tab to switch to. */
  const DRILL_MAP: Record<string, { filterKey: keyof DashboardFilters; nextTab: GroupBy }> = {
    DROName: { filterKey: "droName", nextTab: "ROMName" },
    ROMName: { filterKey: "romName", nextTab: "RSName" },
    RSName:  { filterKey: "rsName",  nextTab: "RSMName" },
  };
  const canDrill = groupBy in DRILL_MAP;
  const { data, isLoading, error } = useActionItems(filters, groupBy);

  const [sortKey, setSortKey] = useState<SortKey>("pace_pct");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [search, setSearch] = useState("");

  const sortedRows = useMemo(() => {
    if (!data?.rows) return [];
    let filtered = data.rows;
    if (search) {
      const q = search.toLowerCase();
      filtered = data.rows.filter((r: ActionItemRow) =>
        r.name?.toLowerCase().includes(q)
      );
    }
    return [...filtered].sort((a: ActionItemRow, b: ActionItemRow) => {
      const aVal = a[sortKey] ?? 0;
      const bVal = b[sortKey] ?? 0;
      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      const aNum = Number(aVal);
      const bNum = Number(bVal);
      return sortDir === "asc" ? aNum - bNum : bNum - aNum;
    });
  }, [data, sortKey, sortDir, search]);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir(key === "name" ? "asc" : "asc");
    }
  }

  /** Drill down: set the filter for the current level and switch to the next tab. */
  function handleRowClick(name: string) {
    const drill = DRILL_MAP[groupBy];
    if (!drill) return;
    setFilter(drill.filterKey, name);
    setGroupBy(drill.nextTab);
    setSearch("");
  }

  // Find the current tab's display label
  const activeTab = TABS.find((t) => t.key === groupBy)!;
  const isClientTab = groupBy === "Client";

  // Build insight data payload (null when data not ready)
  const insightsPayload = useMemo(() => {
    if (!data?.rows) return null;
    const critical = data.rows.filter((r: ActionItemRow) => r.severity === "critical");
    const warning = data.rows.filter((r: ActionItemRow) => r.severity === "warning");
    const onTrack = data.rows.filter((r: ActionItemRow) => r.severity === "on_track" || r.severity === "ahead");
    const revAtRisk = [...critical, ...warning].reduce(
      (sum: number, r: ActionItemRow) => sum + r.revenue_remaining, 0
    );
    return {
      groupBy,
      totalCount: data.rows.length,
      criticalCount: critical.length,
      warningCount: warning.length,
      onTrackCount: onTrack.length,
      revenueAtRisk: revAtRisk,
      criticalItems: [...critical, ...warning].slice(0, 8).map((r: ActionItemRow) => ({
        name: r.name,
        pace_pct: r.pace_pct,
        coverage_pct: r.coverage_pct,
        revenue_remaining: r.revenue_remaining,
        days_remaining: r.days_remaining,
      })),
    };
  }, [data, groupBy]);

  const {
    data: insights,
    isLoading: insightsLoading,
    error: insightsError,
  } = useInsights("action-items", insightsPayload);

  if (error) {
    return (
      <div className="bg-adv-orange-1 border border-adv-orange-2 rounded-lg p-6 text-adv-green-4">
        <p className="font-semibold">Failed to load Action Items</p>
        <p className="text-sm mt-1 opacity-70">{String(error)}</p>
      </div>
    );
  }

  if (isLoading || !data) {
    return <LoadingState message="Analyzing project pace..." />;
  }

  const criticalRows = data.rows.filter((r: ActionItemRow) => r.severity === "critical");
  const warningRows = data.rows.filter((r: ActionItemRow) => r.severity === "warning");
  const onTrackRows = data.rows.filter((r: ActionItemRow) => r.severity === "on_track" || r.severity === "ahead");
  const atRiskRevenue = [...criticalRows, ...warningRows].reduce(
    (sum: number, r: ActionItemRow) => sum + r.revenue_remaining,
    0
  );

  function sortIndicator(key: SortKey) {
    if (sortKey !== key) return <span className="ml-1 opacity-30">{"\u2195"}</span>;
    return <span className="ml-1">{sortDir === "asc" ? "\u2191" : "\u2193"}</span>;
  }

  const thClass =
    "px-3 py-3 font-semibold cursor-pointer select-none hover:bg-adv-green-3/80 transition-colors text-xs uppercase tracking-wider whitespace-nowrap";
  const thStatic =
    "px-3 py-3 font-semibold text-xs uppercase tracking-wider whitespace-nowrap";

  /** Visual pace bar showing coverage (filled) vs timeline position (marker). */
  function PaceBar({ row }: { row: ActionItemRow }) {
    const elapsed = Math.min(row.days_elapsed_pct, 100);
    const coverage = Math.min(row.coverage_pct, 100);
    const barColor =
      row.severity === "critical" ? "bg-adv-orange-3" :
      row.severity === "warning" ? "bg-adv-yellow-3" :
      "bg-adv-green-2";

    return (
      <div className="w-full">
        <div className="relative h-5 bg-adv-green-4/10 rounded overflow-hidden">
          <div
            className={`absolute inset-y-0 left-0 rounded-l ${barColor}`}
            style={{ width: `${Math.max(coverage, 1)}%` }}
          />
          <div
            className="absolute inset-y-0 w-0.5 bg-adv-green-4"
            style={{ left: `${elapsed}%` }}
            title={`${elapsed.toFixed(1)}% of timeline elapsed`}
          />
        </div>
      </div>
    );
  }

  function displayPace(pace: number): string {
    return formatPct(Math.min(pace, 100));
  }

  return (
    <div>
      <FilterBar />

      {/* Group-by tabs */}
      <div className="flex gap-1 mb-6 bg-adv-green-4/5 p-1 rounded-lg w-fit">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => { setGroupBy(tab.key); setSearch(""); }}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
              groupBy === tab.key
                ? "bg-adv-green-4 text-cream shadow-sm"
                : "text-adv-green-4/70 hover:text-adv-green-4 hover:bg-adv-green-1/50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-cream rounded-xl border border-adv-green-1 shadow-sm overflow-hidden">
          <div className="h-1 bg-adv-orange-3" />
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-adv-green-4/60 mb-1">
              Critical
            </p>
            <p className="text-3xl font-bold text-adv-orange-3">
              {criticalRows.length}
            </p>
            <p className="text-xs text-adv-green-4/50 mt-1">
              Pace below 95%
            </p>
          </div>
        </div>
        <div className="bg-cream rounded-xl border border-adv-green-1 shadow-sm overflow-hidden">
          <div className="h-1 bg-adv-yellow-3" />
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-adv-green-4/60 mb-1">
              Warning
            </p>
            <p className="text-3xl font-bold text-adv-yellow-3">
              {warningRows.length}
            </p>
            <p className="text-xs text-adv-green-4/50 mt-1">
              Pace 95–97%
            </p>
          </div>
        </div>
        <div className="bg-cream rounded-xl border border-adv-green-1 shadow-sm overflow-hidden">
          <div className="h-1 bg-adv-green-2" />
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-adv-green-4/60 mb-1">
              On Track
            </p>
            <p className="text-3xl font-bold text-adv-green-3">
              {onTrackRows.length}
            </p>
            <p className="text-xs text-adv-green-4/50 mt-1">
              Pace 97%+
            </p>
          </div>
        </div>
        <div className="bg-cream rounded-xl border border-adv-green-1 shadow-sm overflow-hidden">
          <div className="h-1 bg-adv-orange-2" />
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-adv-green-4/60 mb-1">
              Revenue at Risk
            </p>
            <p className="text-3xl font-bold text-adv-orange-2">
              {formatUSD(atRiskRevenue)}
            </p>
            <p className="text-xs text-adv-green-4/50 mt-1">
              Remaining for critical + warning
            </p>
          </div>
        </div>
      </div>

      {/* AI Insights */}
      <InsightsPanel data={insights} isLoading={insightsLoading} error={insightsError} />

      {/* Explanation */}
      <div className="mb-4 px-1">
        <p className="text-sm text-adv-green-4/70">
          Pace compares <span className="font-semibold">coverage %</span> against{" "}
          <span className="font-semibold">% of project timeline elapsed</span> (Start Date to End Date).
          The vertical line on the progress bar marks where the timeline is; the filled bar shows actual coverage.
        </p>
      </div>

      {/* Table */}
      <div className="bg-cream border border-adv-green-1 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-adv-green-1">
          <h2 className="text-lg font-semibold text-adv-green-4">
            Pace by {activeTab.label}
          </h2>
          <p className="text-xs text-adv-green-4 opacity-60 mt-0.5">
            Active projects only — grouped by {activeTab.label}
          </p>
        </div>

        {/* Search */}
        <div className="px-4 py-3 border-b border-adv-green-1">
          <input
            type="text"
            placeholder={`Search ${activeTab.label.toLowerCase()}s...`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-xs bg-cream border border-adv-green-1 rounded-lg px-3 py-1.5 text-sm text-adv-green-4 placeholder:text-adv-green-4/40 focus:outline-none focus:ring-2 focus:ring-adv-green-2 focus:border-transparent"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-adv-green-4 text-cream border-b-[3px] border-adv-green-2">
                <th className={`text-left ${thClass}`} onClick={() => handleSort("name")}>
                  {activeTab.label} {sortIndicator("name")}
                </th>
                <th className={`text-center ${thStatic}`}>
                  Status
                </th>
                <th className={`text-right ${thClass}`} onClick={() => handleSort("pace_pct")}>
                  Pace {sortIndicator("pace_pct")}
                </th>
                <th className={`text-center ${thStatic} min-w-[180px]`}>
                  Progress
                </th>
                <th className={`text-right ${thClass}`} onClick={() => handleSort("coverage_pct")}>
                  Coverage {sortIndicator("coverage_pct")}
                </th>
                <th className={`text-right ${thClass}`} onClick={() => handleSort("days_elapsed_pct")}>
                  Timeline {sortIndicator("days_elapsed_pct")}
                </th>
                {isClientTab && (
                  <th className={`text-center ${thStatic}`}>
                    Start
                  </th>
                )}
                {isClientTab && (
                  <th className={`text-center ${thStatic}`}>
                    End
                  </th>
                )}
                <th className={`text-right ${thClass}`} onClick={() => handleSort("calls_remaining")}>
                  Calls Left {sortIndicator("calls_remaining")}
                </th>
                <th className={`text-right ${thClass}`} onClick={() => handleSort("revenue_remaining")}>
                  Rev Left {sortIndicator("revenue_remaining")}
                </th>
                {isClientTab && (
                  <th className={`text-right ${thClass}`} onClick={() => handleSort("days_remaining")}>
                    Days Left {sortIndicator("days_remaining")}
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((row: ActionItemRow, idx: number) => {
                const cappedPace = Math.min(row.pace_pct, 100);
                return (
                  <tr
                    key={row.name}
                    onClick={canDrill ? () => handleRowClick(row.name) : undefined}
                    className={`border-b border-adv-green-1 transition-colors ${
                      idx % 2 === 0 ? "bg-cream" : "bg-adv-green-1/10"
                    } hover:bg-adv-green-1/30${canDrill ? " cursor-pointer" : ""}`}
                  >
                    <td className="px-3 py-3 font-medium whitespace-nowrap">
                      {canDrill && <span className="mr-2 text-xs text-adv-green-2">&#9654;</span>}
                      {row.name}
                    </td>
                    <td className="px-3 py-3 text-center">
                      <SeverityBadge severity={row.severity} />
                    </td>
                    <td className={`px-3 py-3 tabular-nums font-semibold ${
                      cappedPace < 95 ? "text-adv-orange-3" :
                      cappedPace < 97 ? "text-adv-yellow-3" :
                      "text-adv-green-3"
                    }`}>
                      {cappedPace >= 97 ? (
                        <div className="flex items-center justify-end">
                          <svg className="w-5 h-5 text-adv-green-2" viewBox="0 0 20 20" fill="currentColor">
                            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.857-9.809a.75.75 0 00-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 10-1.06 1.061l2.5 2.5a.75.75 0 001.137-.089l4-5.5z" clipRule="evenodd" />
                          </svg>
                        </div>
                      ) : (
                        <div className="text-right">{displayPace(row.pace_pct)}</div>
                      )}
                    </td>
                    <td className="px-3 py-3">
                      <PaceBar row={row} />
                    </td>
                    <td className="text-right px-3 py-3 tabular-nums">
                      {formatPct(row.coverage_pct)}
                    </td>
                    <td className="text-right px-3 py-3 tabular-nums">
                      {formatPct(row.days_elapsed_pct)}
                    </td>
                    {isClientTab && (
                      <td className="text-center px-3 py-3 tabular-nums text-xs whitespace-nowrap">
                        {formatDateShort(row.earliest_start)}
                      </td>
                    )}
                    {isClientTab && (
                      <td className="text-center px-3 py-3 tabular-nums text-xs whitespace-nowrap">
                        {formatDateShort(row.latest_end)}
                      </td>
                    )}
                    <td className="text-right px-3 py-3 tabular-nums">
                      {formatNumber(row.calls_remaining)}
                    </td>
                    <td className="text-right px-3 py-3 tabular-nums">
                      {formatUSD(row.revenue_remaining)}
                    </td>
                    {isClientTab && (
                      <td className="text-right px-3 py-3 tabular-nums">
                        {row.days_remaining}d
                      </td>
                    )}
                  </tr>
                );
              })}
              {sortedRows.length === 0 && (
                <tr>
                  <td colSpan={isClientTab ? 11 : 8} className="px-4 py-8 text-center text-adv-green-4 opacity-50">
                    {search
                      ? `No results matching "${search}"`
                      : "No active projects found for the selected filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-2 text-xs text-adv-green-4 opacity-50 border-t border-adv-green-1">
          {sortedRows.length} of {data.rows.length} {activeTab.label.toLowerCase()}(s)
        </div>
      </div>
    </div>
  );
}
