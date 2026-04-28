"use client";

import { useState, useMemo } from "react";
import { useScorecardData } from "@/hooks/useScorecard";
import { useFilters } from "@/hooks/useFilters";
import { FilterBar } from "@/components/layout/FilterBar";
import { LoadingState } from "@/components/layout/LoadingState";
import { formatPct } from "@/utils/formatters";
import type { DashboardFilters, ScorecardRow } from "@/utils/types";
import type { ScorecardTimeView } from "@/queries/scorecard";

/** Time view tabs. */
const TIME_TABS: { key: ScorecardTimeView; label: string }[] = [
  { key: "cycle", label: "Current Cycle" },
  { key: "yesterday", label: "Yesterday" },
  { key: "lastweek", label: "Last Week" },
  { key: "ytd", label: "YTD" },
];

/** Hierarchy tabs for drill-down. */
const HIERARCHY_TABS = [
  { key: "DROName", label: "DRO" },
  { key: "ROMName", label: "ROM" },
  { key: "RSName", label: "RS" },
  { key: "RSMName", label: "Rep" },
] as const;
type HierarchyLevel = (typeof HIERARCHY_TABS)[number]["key"];

type SortKey =
  | "rank"
  | "hierarchy_name"
  | "revenue_goal_pct"
  | "vc_goal_pct"
  | "pa_goal_pct"
  | "merch_goal_pct"
  | "quality_goal_pct"
  | "total_score";
type SortDir = "asc" | "desc";

/** Color for % to goal values. */
function scoreColor(pct: number): string {
  if (pct >= 0.9) return "text-adv-green-3";
  if (pct >= 0.7) return "text-amber-600";
  return "text-adv-orange-3";
}

/** Format a 0-1 ratio as a percentage string. */
function fmtGoalPct(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

/** Format a dollar value. */
function fmtUSD(value: number): string {
  if (Math.abs(value) >= 1_000_000) return `$${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) return `$${(value / 1_000).toFixed(1)}K`;
  return `$${value.toFixed(0)}`;
}

/**
 * Scorecard client component.
 * Time view tabs + hierarchy drill-down + territory rankings.
 */
export function ScorecardClient() {
  const { filters, setFilter } = useFilters();

  const [timeView, setTimeView] = useState<ScorecardTimeView>("cycle");
  const [groupBy, setGroupBy] = useState<HierarchyLevel>("DROName");
  const [sortKey, setSortKey] = useState<SortKey>("total_score");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [search, setSearch] = useState("");

  const { data, isLoading, error } = useScorecardData(groupBy, filters, timeView);

  /** Drill-down map: click a row to filter + go to next level. */
  const DRILL_MAP: Record<string, { filterKey: keyof DashboardFilters; nextTab: HierarchyLevel }> = {
    DROName: { filterKey: "droName", nextTab: "ROMName" },
    ROMName: { filterKey: "romName", nextTab: "RSName" },
    RSName: { filterKey: "rsName", nextTab: "RSMName" },
  };
  const canDrill = groupBy in DRILL_MAP;

  // Sorted + filtered rows
  const sortedRows = useMemo(() => {
    if (!data?.rows) return [];
    let rows = data.rows;
    if (search) {
      const q = search.toLowerCase();
      rows = rows.filter((r) => r.hierarchy_name?.toLowerCase().includes(q));
    }
    return [...rows].sort((a, b) => {
      const aVal = a[sortKey] ?? 0;
      const bVal = b[sortKey] ?? 0;
      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sortDir === "asc" ? Number(aVal) - Number(bVal) : Number(bVal) - Number(aVal);
    });
  }, [data, sortKey, sortDir, search]);

  // Summary KPIs (averages across all rows)
  const summary = useMemo(() => {
    if (!data?.rows || data.rows.length === 0) {
      return { totalScore: 0, revenue: 0, vc: 0, pa: 0, merch: 0, quality: 0, count: 0 };
    }
    const rows = data.rows;
    const count = rows.length;
    return {
      totalScore: rows.reduce((s, r) => s + r.total_score, 0) / count,
      revenue: rows.reduce((s, r) => s + r.revenue_goal_pct, 0) / count,
      vc: rows.reduce((s, r) => s + r.vc_goal_pct, 0) / count,
      pa: rows.reduce((s, r) => s + r.pa_goal_pct, 0) / count,
      merch: rows.reduce((s, r) => s + r.merch_goal_pct, 0) / count,
      quality: rows.reduce((s, r) => s + r.quality_goal_pct, 0) / count,
      count,
    };
  }, [data]);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir(key === "hierarchy_name" ? "asc" : "desc");
    }
  }

  function handleDrillDown(name: string) {
    const drill = DRILL_MAP[groupBy];
    if (!drill) return;
    setFilter(drill.filterKey, name);
    setGroupBy(drill.nextTab);
    setSearch("");
  }

  function sortIndicator(active: boolean, dir: SortDir) {
    if (!active) return <span className="ml-1 opacity-30">{"\u2195"}</span>;
    return <span className="ml-1">{dir === "asc" ? "\u2191" : "\u2193"}</span>;
  }

  if (error) {
    return (
      <div>
        <FilterBar />
        <div className="bg-adv-orange-1 border border-adv-orange-2 rounded-lg p-6 text-adv-green-4">
          <p className="font-semibold">Failed to load Scorecard</p>
          <p className="text-sm mt-1 opacity-70">{String(error)}</p>
        </div>
      </div>
    );
  }

  const thClass =
    "px-3 py-3 font-semibold cursor-pointer select-none hover:bg-adv-green-3/80 transition-colors text-xs uppercase tracking-wider whitespace-nowrap";

  return (
    <div>
      <FilterBar />

      {/* Time view tabs */}
      <div className="flex gap-1 mb-4 bg-adv-green-4/5 p-1 rounded-lg w-fit">
        {TIME_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => { setTimeView(tab.key); setSearch(""); }}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
              timeView === tab.key
                ? "bg-adv-green-4 text-cream shadow-sm"
                : "text-adv-green-4/70 hover:text-adv-green-4 hover:bg-adv-green-1/50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Hierarchy sub-tabs */}
      <div className="flex gap-1 mb-6 bg-adv-green-4/5 p-1 rounded-lg w-fit">
        {HIERARCHY_TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => { setGroupBy(tab.key); setSearch(""); }}
            className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
              groupBy === tab.key
                ? "bg-adv-green-3 text-cream shadow-sm"
                : "text-adv-green-4/70 hover:text-adv-green-4 hover:bg-adv-green-1/50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-6">
        {[
          { label: "Total Score", value: summary.totalScore, isTotalScore: true },
          { label: "Revenue (40%)", value: summary.revenue },
          { label: "Value Creation (12.5%)", value: summary.vc },
          { label: "Positive Action (12.5%)", value: summary.pa },
          { label: "Merch Units (12.5%)", value: summary.merch },
          { label: "Quality (8.5%)", value: summary.quality },
        ].map((card) => (
          <div
            key={card.label}
            className={`rounded-lg p-4 border ${
              card.isTotalScore
                ? "bg-adv-green-4 border-adv-green-3 text-cream"
                : "bg-adv-green-4/5 border-adv-green-3/30"
            }`}
          >
            <p className={`text-[10px] uppercase tracking-wider font-semibold mb-1 ${
              card.isTotalScore ? "text-adv-green-2" : "text-adv-green-4/60"
            }`}>
              {card.label}
            </p>
            <p className={`text-2xl font-bold ${
              card.isTotalScore ? "text-cream" : scoreColor(card.value)
            }`}>
              {fmtGoalPct(card.value)}
            </p>
          </div>
        ))}
      </div>

      {/* Search */}
      <div className="mb-4">
        <input
          type="text"
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-sm px-3 py-2 rounded-lg border border-adv-green-1 bg-cream text-adv-green-4 text-sm placeholder:text-adv-green-4/40 focus:outline-none focus:ring-2 focus:ring-adv-green-2"
        />
      </div>

      {isLoading ? (
        <LoadingState />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-adv-green-3/30 bg-adv-green-4/5">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-adv-green-4 text-cream">
                <th className={thClass} onClick={() => handleSort("rank")}>
                  #{sortIndicator(sortKey === "rank", sortDir)}
                </th>
                <th className={`${thClass} text-left`} onClick={() => handleSort("hierarchy_name")}>
                  {HIERARCHY_TABS.find((t) => t.key === groupBy)?.label || "Name"}
                  {sortIndicator(sortKey === "hierarchy_name", sortDir)}
                </th>
                <th className={thClass} onClick={() => handleSort("revenue_goal_pct")}>
                  Revenue (40%){sortIndicator(sortKey === "revenue_goal_pct", sortDir)}
                </th>
                <th className={thClass} onClick={() => handleSort("vc_goal_pct")}>
                  Value Creation (12.5%){sortIndicator(sortKey === "vc_goal_pct", sortDir)}
                </th>
                <th className={thClass} onClick={() => handleSort("pa_goal_pct")}>
                  Positive Action (12.5%){sortIndicator(sortKey === "pa_goal_pct", sortDir)}
                </th>
                <th className={thClass} onClick={() => handleSort("merch_goal_pct")}>
                  Merch/Call (12.5%){sortIndicator(sortKey === "merch_goal_pct", sortDir)}
                </th>
                <th className={thClass} onClick={() => handleSort("quality_goal_pct")}>
                  Quality (8.5%){sortIndicator(sortKey === "quality_goal_pct", sortDir)}
                </th>
                <th className={thClass} onClick={() => handleSort("total_score")}>
                  Total Score{sortIndicator(sortKey === "total_score", sortDir)}
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-8 text-center text-adv-green-4/50">
                    No scorecard data found
                  </td>
                </tr>
              ) : (
                sortedRows.map((row) => (
                  <tr
                    key={row.hierarchy_name}
                    className={`border-t border-adv-green-4/10 hover:bg-adv-green-1/40 transition-colors ${
                      canDrill ? "cursor-pointer" : ""
                    }`}
                    onClick={() => canDrill && handleDrillDown(row.hierarchy_name)}
                  >
                    <td className="px-3 py-3 text-center text-adv-green-4/60 font-mono text-xs">
                      {row.rank}
                    </td>
                    <td className="px-3 py-3 font-medium text-adv-green-4">
                      {row.hierarchy_name}
                      {canDrill && (
                        <span className="ml-1 text-adv-green-2 text-xs">{"\u203A"}</span>
                      )}
                    </td>
                    <MetricCell value={row.revenue_goal_pct} actual={formatPct(row.revenue_pct)} goal="97%" />
                    <MetricCell value={row.vc_goal_pct} actual={fmtUSD(row.value_creation)} goal={fmtUSD(row.vc_goal)} />
                    <MetricCell value={row.pa_goal_pct} actual={fmtGoalPct(row.pa_pct)} goal={fmtGoalPct(row.pa_goal)} />
                    <MetricCell value={row.merch_goal_pct} actual={row.merch_per_call.toFixed(1)} goal={row.merch_goal.toFixed(1)} />
                    <MetricCell value={row.quality_goal_pct} actual={fmtGoalPct(row.quality_pct)} goal={fmtGoalPct(row.quality_goal)} />
                    <td className={`px-3 py-3 text-center font-bold ${scoreColor(row.total_score)}`}>
                      {fmtGoalPct(row.total_score)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {data && (
        <p className="text-xs text-adv-green-4/40 mt-3">
          {sortedRows.length} territories &middot; Period {data.effectivePeriod}
        </p>
      )}
    </div>
  );
}

/** Renders a metric cell with % to goal (colored) and actual/goal underneath. */
function MetricCell({ value, actual, goal }: { value: number; actual: string; goal: string }) {
  return (
    <td className="px-3 py-3 text-center">
      <span className={`font-semibold ${scoreColor(value)}`}>{fmtGoalPct(value)}</span>
      <br />
      <span className="text-[10px] text-adv-green-4/50">{actual}/{goal}</span>
    </td>
  );
}
