"use client";

import { useState, useMemo } from "react";
import { formatPct, formatUSD, formatNumber } from "@/utils/formatters";
import type { CoverageHierarchyRow } from "@/utils/types";

type SortKey = "hierarchy_name" | "coverage_pct" | "revenue_pct" | "total_valid_calls" | "client_frequency" | "completed_revenue" | "target_revenue" | "revenue_remaining";
type SortDir = "asc" | "desc";

interface HierarchyTableProps {
  rows: CoverageHierarchyRow[];
  levelLabel: string;
  childLevel?: string;
  onDrillDown?: (name: string) => void;
}

/**
 * Sortable, searchable hierarchy table with brand styling.
 * Table headers in Green 4 with Green 2 accent border.
 * Sort by clicking column headers; search filters rows by name.
 * Clicking a row triggers drill-down navigation.
 */
export function HierarchyTable({
  rows,
  levelLabel,
  childLevel,
  onDrillDown,
}: HierarchyTableProps) {
  const [sortKey, setSortKey] = useState<SortKey>("revenue_remaining");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [search, setSearch] = useState("");

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir(key === "hierarchy_name" ? "asc" : "desc");
    }
  }

  const sortedRows = useMemo(() => {
    let filtered = rows;
    if (search) {
      const q = search.toLowerCase();
      filtered = rows.filter((r) => r.hierarchy_name?.toLowerCase().includes(q));
    }
    return [...filtered].sort((a, b) => {
      const aVal = a[sortKey] ?? 0;
      const bVal = b[sortKey] ?? 0;
      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      const aNum = Number(aVal);
      const bNum = Number(bVal);
      return sortDir === "asc" ? aNum - bNum : bNum - aNum;
    });
  }, [rows, sortKey, sortDir, search]);

  function progressColor(pct: number): string {
    if (pct >= 80) return "bg-adv-green-2";
    if (pct >= 50) return "bg-adv-orange-2";
    return "bg-adv-orange-3";
  }

  function sortIndicator(key: SortKey) {
    if (sortKey !== key) return <span className="ml-1 opacity-30">{"\u2195"}</span>;
    return <span className="ml-1">{sortDir === "asc" ? "\u2191" : "\u2193"}</span>;
  }

  const thClass = "px-4 py-3 font-semibold cursor-pointer select-none hover:bg-adv-green-3/80 transition-colors text-xs uppercase tracking-wider";

  return (
    <div>
      {/* Search bar */}
      <div className="px-4 py-3 border-b border-adv-green-1">
        <input
          type="text"
          placeholder={`Search ${levelLabel.toLowerCase()}...`}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-xs bg-cream border border-adv-green-1 rounded-lg px-3 py-1.5 text-sm text-adv-green-4 placeholder:text-adv-green-4/40 focus:outline-none focus:ring-2 focus:ring-adv-green-2 focus:border-transparent"
        />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-adv-green-4 text-cream border-b-[3px] border-adv-green-2">
              <th className={`text-left ${thClass}`} onClick={() => handleSort("hierarchy_name")}>
                {levelLabel} {sortIndicator("hierarchy_name")}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => handleSort("coverage_pct")}>
                Coverage % {sortIndicator("coverage_pct")}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => handleSort("revenue_pct")}>
                Revenue % {sortIndicator("revenue_pct")}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => handleSort("total_valid_calls")}>
                Completed Calls {sortIndicator("total_valid_calls")}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => handleSort("client_frequency")}>
                Target Calls {sortIndicator("client_frequency")}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => handleSort("completed_revenue")}>
                Earned Rev. {sortIndicator("completed_revenue")}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => handleSort("target_revenue")}>
                Target Rev. {sortIndicator("target_revenue")}
              </th>
              <th className={`text-right ${thClass}`} onClick={() => handleSort("revenue_remaining")}>
                Rev. Remaining {sortIndicator("revenue_remaining")}
              </th>
            </tr>
          </thead>
          <tbody>
            {sortedRows.map((row, idx) => {
              const coveragePct = row.coverage_pct || 0;
              return (
                <tr
                  key={row.hierarchy_name}
                  className={`border-b border-adv-green-1 cursor-pointer transition-colors ${
                    idx % 2 === 0 ? "bg-cream" : "bg-adv-green-1/10"
                  } hover:bg-adv-green-1/30`}
                  onClick={() => {
                    if (onDrillDown) onDrillDown(row.hierarchy_name);
                  }}
                >
                  <td className="px-4 py-3 font-medium">
                    {(onDrillDown || childLevel) && (
                      <span className="mr-2 text-xs text-adv-green-2">{"\u25B6"}</span>
                    )}
                    {row.hierarchy_name}
                  </td>
                  <td className="text-right px-4 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <span className={coveragePct < 50 ? "text-adv-orange-3 font-semibold" : ""}>
                        {formatPct(coveragePct)}
                      </span>
                      <div className="w-20 h-2 bg-adv-green-1 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-500 ${progressColor(coveragePct)}`}
                          style={{ width: `${Math.min(100, coveragePct)}%` }}
                        />
                      </div>
                    </div>
                  </td>
                  <td className="text-right px-4 py-3">
                    <span className={(row.revenue_pct || 0) < 50 ? "text-adv-orange-3 font-semibold" : ""}>
                      {formatPct(row.revenue_pct || 0)}
                    </span>
                  </td>
                  <td className="text-right px-4 py-3 tabular-nums">
                    {formatNumber(row.total_valid_calls || 0)}
                  </td>
                  <td className="text-right px-4 py-3 tabular-nums">
                    {formatNumber(row.client_frequency || 0)}
                  </td>
                  <td className="text-right px-4 py-3 tabular-nums">
                    {formatUSD(row.completed_revenue || 0)}
                  </td>
                  <td className="text-right px-4 py-3 tabular-nums">
                    {formatUSD(row.target_revenue || 0)}
                  </td>
                  <td className="text-right px-4 py-3 font-semibold tabular-nums">
                    {formatUSD(row.revenue_remaining || 0)}
                  </td>
                </tr>
              );
            })}
            {sortedRows.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-adv-green-4 opacity-50">
                  {search ? `No results matching "${search}"` : "No data available for the selected filters."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Row count footer */}
      <div className="px-4 py-2 text-xs text-adv-green-4 opacity-50 border-t border-adv-green-1">
        {sortedRows.length} of {rows.length} {levelLabel.toLowerCase()}(s)
      </div>
    </div>
  );
}
