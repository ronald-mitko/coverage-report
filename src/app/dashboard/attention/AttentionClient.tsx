"use client";

import { useState, useMemo } from "react";
import { useClientAttention } from "@/hooks/useClientAttention";
import { useFilters } from "@/hooks/useFilters";
import { FilterBar } from "@/components/layout/FilterBar";
import { LoadingState } from "@/components/layout/LoadingState";
import { formatUSD, formatNumber, formatPct } from "@/utils/formatters";
import type { ClientAttentionRow } from "@/utils/types";

type SortKey =
  | "client"
  | "revenue_per_week_change"
  | "revenue_per_week_change_pct"
  | "current_revenue_per_week"
  | "previous_revenue_per_week"
  | "calls_per_week_change"
  | "coverage_change";
type SortDir = "asc" | "desc";

/** Formats period number (202602) to readable label (Feb 2026). */
function formatPeriodLabel(period: string): string {
  const str = String(period);
  if (str.length !== 6) return str;
  const year = str.slice(0, 4);
  const month = parseInt(str.slice(4), 10);
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  return `${months[month - 1] || str.slice(4)} ${year}`;
}

/** Color for change values: green for positive, orange/red for negative. */
function changeColor(value: number): string {
  if (value > 0) return "text-adv-green-3";
  if (value < 0) return "text-adv-orange-3 font-semibold";
  return "";
}

/** Formats a change value with a + or - prefix. */
function formatChange(value: number, formatter: (v: number) => string): string {
  const prefix = value > 0 ? "+" : "";
  return `${prefix}${formatter(value)}`;
}

/**
 * Client Attention page component.
 * Shows clients with significant period-over-period drops in revenue and calls.
 * All comparisons are normalized to per-week values to account for 4-week vs 5-week periods.
 */
export function AttentionClient() {
  const { filters } = useFilters();
  const { data, isLoading, error } = useClientAttention(filters);

  const [sortKey, setSortKey] = useState<SortKey>("revenue_per_week_change");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [search, setSearch] = useState("");

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir(key === "client" ? "asc" : "asc");
    }
  }

  const sortedRows = useMemo(() => {
    if (!data?.rows) return [];
    let filtered = data.rows;
    if (search) {
      const q = search.toLowerCase();
      filtered = data.rows.filter((r: ClientAttentionRow) =>
        r.client?.toLowerCase().includes(q)
      );
    }
    return [...filtered].sort((a: ClientAttentionRow, b: ClientAttentionRow) => {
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

  // Clients missing from current period (had activity before, zero now)
  const missingClients = useMemo(() => {
    if (!data?.rows) return [];
    return data.rows.filter((r: ClientAttentionRow) =>
      r.current_calls === 0 && r.current_revenue === 0 && (r.previous_calls > 0 || r.previous_revenue > 0)
    ).sort((a: ClientAttentionRow, b: ClientAttentionRow) => b.previous_revenue - a.previous_revenue);
  }, [data]);

  // Clients new this period (no prior activity)
  const newClients = useMemo(() => {
    if (!data?.rows) return [];
    return data.rows.filter((r: ClientAttentionRow) =>
      r.previous_calls === 0 && r.previous_revenue === 0 && (r.current_calls > 0 || r.current_revenue > 0)
    ).sort((a: ClientAttentionRow, b: ClientAttentionRow) => b.current_revenue - a.current_revenue);
  }, [data]);

  if (error) {
    return (
      <div className="bg-adv-orange-1 border border-adv-orange-2 rounded-lg p-6 text-adv-green-4">
        <p className="font-semibold">Failed to load Client Attention data</p>
        <p className="text-sm mt-1 opacity-70">{String(error)}</p>
      </div>
    );
  }

  if (isLoading || !data) {
    return <LoadingState message="Analyzing client trends..." />;
  }

  // Get weeks from first row (same for all rows since it's period-level)
  const currentWeeks = data.rows[0]?.current_weeks ?? 4;
  const previousWeeks = data.rows[0]?.previous_weeks ?? 4;
  const weeksDiffer = Math.round(currentWeeks) !== Math.round(previousWeeks);

  // Summary cards — use normalized per-week values
  const decliningClients = data.rows.filter((r: ClientAttentionRow) => r.revenue_per_week_change < 0);
  const totalRevPerWeekAtRisk = decliningClients.reduce(
    (sum: number, r: ClientAttentionRow) => sum + Math.abs(r.revenue_per_week_change),
    0
  );
  const decliningCallsCount = data.rows.filter((r: ClientAttentionRow) => r.calls_per_week_change < 0).length;

  function sortIndicator(key: SortKey) {
    if (sortKey !== key) return <span className="ml-1 opacity-30">{"\u2195"}</span>;
    return <span className="ml-1">{sortDir === "asc" ? "\u2191" : "\u2193"}</span>;
  }

  const thClass =
    "px-4 py-3 font-semibold cursor-pointer select-none hover:bg-adv-green-3/80 transition-colors text-xs uppercase tracking-wider";

  return (
    <div>
      <FilterBar />

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <div className="bg-cream rounded-xl border border-adv-green-1 shadow-sm overflow-hidden">
          <div className="h-1 bg-adv-orange-3" />
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-adv-green-4/60 mb-1">
              Clients with Revenue Drop
            </p>
            <p className="text-3xl font-bold text-adv-orange-3">
              {decliningClients.length}
            </p>
            <p className="text-xs text-adv-green-4/50 mt-1">
              of {data.rows.length} total clients (per-week normalized)
            </p>
          </div>
        </div>
        <div className="bg-cream rounded-xl border border-adv-green-1 shadow-sm overflow-hidden">
          <div className="h-1 bg-adv-orange-3" />
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-adv-green-4/60 mb-1">
              Revenue/Wk at Risk
            </p>
            <p className="text-3xl font-bold text-adv-orange-3">
              {formatUSD(totalRevPerWeekAtRisk)}
            </p>
            <p className="text-xs text-adv-green-4/50 mt-1">
              Combined per-week decline across dropping clients
            </p>
          </div>
        </div>
        <div className="bg-cream rounded-xl border border-adv-green-1 shadow-sm overflow-hidden">
          <div className="h-1 bg-adv-orange-2" />
          <div className="p-5">
            <p className="text-xs font-semibold uppercase tracking-wider text-adv-green-4/60 mb-1">
              Clients with Fewer Calls/Wk
            </p>
            <p className="text-3xl font-bold text-adv-orange-2">
              {decliningCallsCount}
            </p>
            <p className="text-xs text-adv-green-4/50 mt-1">
              Per-week call rate dropped vs prior period
            </p>
          </div>
        </div>
      </div>

      {/* Period comparison label */}
      <div className="mb-4 px-1">
        <p className="text-sm text-adv-green-4/70">
          Comparing{" "}
          <span className="font-semibold text-adv-green-4">
            {formatPeriodLabel(data.currentPeriod)}
          </span>
          <span className="text-adv-green-4/50"> ({Math.round(currentWeeks)} wks)</span>
          {" "}vs{" "}
          <span className="font-semibold text-adv-green-4">
            {formatPeriodLabel(data.previousPeriod)}
          </span>
          <span className="text-adv-green-4/50"> ({Math.round(previousWeeks)} wks)</span>
        </p>
        {weeksDiffer && (
          <p className="text-xs text-adv-orange-2 mt-1">
            Periods have different week counts — values are normalized to per-week rates for fair comparison
          </p>
        )}
      </div>

      {/* Table */}
      <div className="bg-cream border border-adv-green-1 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-adv-green-1">
          <h2 className="text-lg font-semibold text-adv-green-4">
            Client Period-over-Period Comparison
          </h2>
          <p className="text-xs text-adv-green-4 opacity-60 mt-0.5">
            All values normalized to per-week rates — click column headers to re-sort
          </p>
        </div>

        {/* Search */}
        <div className="px-4 py-3 border-b border-adv-green-1">
          <input
            type="text"
            placeholder="Search clients..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-xs bg-cream border border-adv-green-1 rounded-lg px-3 py-1.5 text-sm text-adv-green-4 placeholder:text-adv-green-4/40 focus:outline-none focus:ring-2 focus:ring-adv-green-2 focus:border-transparent"
          />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-adv-green-4 text-cream border-b-[3px] border-adv-green-2">
                <th
                  className={`text-left ${thClass}`}
                  onClick={() => handleSort("client")}
                >
                  Client {sortIndicator("client")}
                </th>
                <th
                  className={`text-right ${thClass}`}
                  onClick={() => handleSort("revenue_per_week_change")}
                >
                  Rev/Wk Change {sortIndicator("revenue_per_week_change")}
                </th>
                <th
                  className={`text-right ${thClass}`}
                  onClick={() => handleSort("revenue_per_week_change_pct")}
                >
                  Rev/Wk Change % {sortIndicator("revenue_per_week_change_pct")}
                </th>
                <th
                  className={`text-right ${thClass}`}
                  onClick={() => handleSort("current_revenue_per_week")}
                >
                  Current Rev/Wk {sortIndicator("current_revenue_per_week")}
                </th>
                <th
                  className={`text-right ${thClass}`}
                  onClick={() => handleSort("previous_revenue_per_week")}
                >
                  Prior Rev/Wk {sortIndicator("previous_revenue_per_week")}
                </th>
                <th
                  className={`text-right ${thClass}`}
                  onClick={() => handleSort("calls_per_week_change")}
                >
                  Calls/Wk Change {sortIndicator("calls_per_week_change")}
                </th>
                <th
                  className={`text-right ${thClass}`}
                  onClick={() => handleSort("coverage_change")}
                >
                  Coverage Change {sortIndicator("coverage_change")}
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedRows.map((row: ClientAttentionRow, idx: number) => (
                <tr
                  key={row.client}
                  className={`border-b border-adv-green-1 transition-colors ${
                    idx % 2 === 0 ? "bg-cream" : "bg-adv-green-1/10"
                  } hover:bg-adv-green-1/30`}
                >
                  <td className="px-4 py-3 font-medium">{row.client}</td>
                  <td className={`text-right px-4 py-3 tabular-nums ${changeColor(row.revenue_per_week_change)}`}>
                    {formatChange(row.revenue_per_week_change, formatUSD)}
                  </td>
                  <td className={`text-right px-4 py-3 tabular-nums ${changeColor(row.revenue_per_week_change_pct)}`}>
                    {formatChange(row.revenue_per_week_change_pct, (v) => formatPct(v))}
                  </td>
                  <td className="text-right px-4 py-3 tabular-nums">
                    {formatUSD(row.current_revenue_per_week)}
                  </td>
                  <td className="text-right px-4 py-3 tabular-nums">
                    {formatUSD(row.previous_revenue_per_week)}
                  </td>
                  <td className={`text-right px-4 py-3 tabular-nums ${changeColor(row.calls_per_week_change)}`}>
                    {formatChange(Math.round(row.calls_per_week_change), formatNumber)}
                  </td>
                  <td className={`text-right px-4 py-3 tabular-nums ${changeColor(row.coverage_change)}`}>
                    {formatChange(row.coverage_change, (v) => formatPct(v))}
                  </td>
                </tr>
              ))}
              {sortedRows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-adv-green-4 opacity-50">
                    {search
                      ? `No clients matching "${search}"`
                      : "No data available for the selected filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-2 text-xs text-adv-green-4 opacity-50 border-t border-adv-green-1">
          {sortedRows.length} of {data.rows.length} client(s)
        </div>
      </div>

      {/* Missing and New clients side by side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
        {/* Clients missing from current period */}
        <div className="bg-cream border border-adv-green-1 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-adv-green-1">
            <h2 className="text-lg font-semibold text-adv-orange-3">
              Clients Missing This Period
            </h2>
            <p className="text-xs text-adv-green-4 opacity-60 mt-0.5">
              Had activity in {formatPeriodLabel(data.previousPeriod)} but none in {formatPeriodLabel(data.currentPeriod)}
            </p>
          </div>
          {missingClients.length === 0 ? (
            <div className="px-4 py-6 text-center text-adv-green-4 opacity-50 text-sm">
              No clients dropped off this period
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-adv-green-4 text-cream border-b-[3px] border-adv-orange-3">
                    <th className="text-left px-4 py-2 text-xs font-semibold uppercase tracking-wider">Client</th>
                    <th className="text-right px-4 py-2 text-xs font-semibold uppercase tracking-wider">Prior Revenue</th>
                    <th className="text-right px-4 py-2 text-xs font-semibold uppercase tracking-wider">Prior Calls</th>
                    <th className="text-right px-4 py-2 text-xs font-semibold uppercase tracking-wider">Prior Coverage</th>
                  </tr>
                </thead>
                <tbody>
                  {missingClients.map((row: ClientAttentionRow, idx: number) => (
                    <tr
                      key={row.client}
                      className={`border-b border-adv-green-1 ${
                        idx % 2 === 0 ? "bg-cream" : "bg-adv-green-1/10"
                      }`}
                    >
                      <td className="px-4 py-2 font-medium">{row.client}</td>
                      <td className="text-right px-4 py-2 tabular-nums">{formatUSD(row.previous_revenue)}</td>
                      <td className="text-right px-4 py-2 tabular-nums">{formatNumber(row.previous_calls)}</td>
                      <td className="text-right px-4 py-2 tabular-nums">{formatPct(row.previous_coverage_pct)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="px-4 py-2 text-xs text-adv-green-4 opacity-50 border-t border-adv-green-1">
                {missingClients.length} client(s) — {formatUSD(missingClients.reduce((s: number, r: ClientAttentionRow) => s + r.previous_revenue, 0))} lost revenue
              </div>
            </div>
          )}
        </div>

        {/* Clients new this period */}
        <div className="bg-cream border border-adv-green-1 rounded-lg overflow-hidden">
          <div className="px-4 py-3 border-b border-adv-green-1">
            <h2 className="text-lg font-semibold text-adv-green-3">
              New Clients This Period
            </h2>
            <p className="text-xs text-adv-green-4 opacity-60 mt-0.5">
              Active in {formatPeriodLabel(data.currentPeriod)} but not in {formatPeriodLabel(data.previousPeriod)}
            </p>
          </div>
          {newClients.length === 0 ? (
            <div className="px-4 py-6 text-center text-adv-green-4 opacity-50 text-sm">
              No new clients this period
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-adv-green-4 text-cream border-b-[3px] border-adv-green-2">
                    <th className="text-left px-4 py-2 text-xs font-semibold uppercase tracking-wider">Client</th>
                    <th className="text-right px-4 py-2 text-xs font-semibold uppercase tracking-wider">Current Revenue</th>
                    <th className="text-right px-4 py-2 text-xs font-semibold uppercase tracking-wider">Current Calls</th>
                    <th className="text-right px-4 py-2 text-xs font-semibold uppercase tracking-wider">Coverage</th>
                  </tr>
                </thead>
                <tbody>
                  {newClients.map((row: ClientAttentionRow, idx: number) => (
                    <tr
                      key={row.client}
                      className={`border-b border-adv-green-1 ${
                        idx % 2 === 0 ? "bg-cream" : "bg-adv-green-1/10"
                      }`}
                    >
                      <td className="px-4 py-2 font-medium">{row.client}</td>
                      <td className="text-right px-4 py-2 tabular-nums">{formatUSD(row.current_revenue)}</td>
                      <td className="text-right px-4 py-2 tabular-nums">{formatNumber(row.current_calls)}</td>
                      <td className="text-right px-4 py-2 tabular-nums">{formatPct(row.current_coverage_pct)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="px-4 py-2 text-xs text-adv-green-4 opacity-50 border-t border-adv-green-1">
                {newClients.length} client(s) — {formatUSD(newClients.reduce((s: number, r: ClientAttentionRow) => s + r.current_revenue, 0))} new revenue
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
