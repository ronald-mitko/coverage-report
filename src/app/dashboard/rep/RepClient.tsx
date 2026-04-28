"use client";

import { useState, useMemo } from "react";
import { useCoverageData } from "@/hooks/useCoverageData";
import { usePriorityStores } from "@/hooks/usePriorityStores";
import { useCurrentCycle } from "@/hooks/useCurrentCycle";
import { useFilters } from "@/hooks/useFilters";
import { FilterBar } from "@/components/layout/FilterBar";
import { LoadingState } from "@/components/layout/LoadingState";
import { KpiGrid } from "@/components/kpi/KpiGrid";
import { CycleProgressWidget } from "@/components/kpi/CycleProgressWidget";
import { formatPct, formatUSD, formatNumber } from "@/utils/formatters";
import type { PriorityStore } from "@/utils/types";

type SortKey =
  | "storeName"
  | "client"
  | "coveragePct"
  | "revenuePct"
  | "callsRemaining"
  | "revenueRemaining";
type SortDir = "asc" | "desc";

/** Formats a date string (YYYY-MM-DD) to "Feb 20". */
function formatDateShort(dateStr: string): string {
  if (!dateStr) return "\u2014";
  const d = new Date(dateStr + "T00:00:00");
  if (isNaN(d.getTime())) return dateStr;
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

/**
 * Rep View — shows personal KPIs, cycle progress, and priority store list.
 * Stores are ranked by revenue remaining (highest opportunity first).
 * Zero-coverage stores are flagged with a "No Calls" badge.
 */
export function RepClient() {
  const { filters } = useFilters();
  const { data, isLoading, error } = useCoverageData("RSMName", filters);
  const { data: storeData, isLoading: storesLoading, error: storesError } = usePriorityStores(filters);
  const { data: cycle, isLoading: cycleLoading } = useCurrentCycle();

  const [sortKey, setSortKey] = useState<SortKey>("revenueRemaining");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [search, setSearch] = useState("");
  const [showZeroOnly, setShowZeroOnly] = useState(false);

  const sortedStores = useMemo(() => {
    if (!storeData?.stores) return [];
    let filtered = storeData.stores;
    if (showZeroOnly) {
      filtered = filtered.filter((s: PriorityStore) => s.isZeroCoverage);
    }
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter((s: PriorityStore) =>
        s.storeName?.toLowerCase().includes(q) ||
        s.storeNumber?.toLowerCase().includes(q) ||
        s.city?.toLowerCase().includes(q) ||
        s.state?.toLowerCase().includes(q) ||
        s.client?.toLowerCase().includes(q) ||
        s.artsMasterChain?.toLowerCase().includes(q)
      );
    }
    return [...filtered].sort((a: PriorityStore, b: PriorityStore) => {
      const aVal = a[sortKey] ?? 0;
      const bVal = b[sortKey] ?? 0;
      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sortDir === "asc" ? Number(aVal) - Number(bVal) : Number(bVal) - Number(aVal);
    });
  }, [storeData, sortKey, sortDir, search, showZeroOnly]);

  function handleSort(key: SortKey) {
    if (sortKey === key) {
      setSortDir(sortDir === "asc" ? "desc" : "asc");
    } else {
      setSortKey(key);
      setSortDir(key === "storeName" || key === "client" ? "asc" : "desc");
    }
  }

  if (error) {
    return (
      <div className="bg-adv-orange-1 border border-adv-orange-2 rounded-lg p-6 text-adv-green-4">
        <p className="font-semibold">Failed to load Rep data</p>
        <p className="text-sm mt-1 opacity-70">{String(error)}</p>
      </div>
    );
  }

  if (isLoading || !data) {
    return <LoadingState message="Loading Rep data..." />;
  }

  const defaultSummary = {
    total_valid_calls: 0,
    client_frequency: 0,
    completed_revenue: 0,
    target_revenue: 0,
    coverage_pct: 0,
    revenue_pct: 0,
  };

  const zeroCoverageCount = storeData?.stores.filter((s: PriorityStore) => s.isZeroCoverage).length || 0;

  function sortIndicator(key: SortKey) {
    if (sortKey !== key) return <span className="ml-1 opacity-30">{"\u2195"}</span>;
    return <span className="ml-1">{sortDir === "asc" ? "\u2191" : "\u2193"}</span>;
  }

  const thClass =
    "px-3 py-3 font-semibold cursor-pointer select-none hover:bg-adv-green-3/80 transition-colors text-xs uppercase tracking-wider whitespace-nowrap";

  return (
    <div>
      <FilterBar />

      {/* KPIs + Cycle in a grid */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4 mb-6">
        <div className="lg:col-span-3">
          <KpiGrid summary={data.summary || defaultSummary} />
        </div>
        <CycleProgressWidget cycle={cycle} isLoading={cycleLoading} />
      </div>

      {/* Priority Store List */}
      <div className="bg-cream border border-adv-green-1 rounded-lg overflow-hidden">
        <div className="px-4 py-3 border-b border-adv-green-1">
          <h2 className="text-lg font-semibold text-adv-green-4">
            {filters.rsmName
              ? `${filters.rsmName} — Priority Stores`
              : "Priority Stores"}
          </h2>
          <p className="text-xs text-adv-green-4 opacity-60 mt-0.5">
            Active projects ranked by revenue remaining
          </p>
        </div>

        {!filters.rsmName ? (
          <div className="p-8 text-center">
            <p className="text-adv-green-4 font-medium">Select a Rep from the filters above</p>
            <p className="text-sm text-adv-green-4/50 mt-1">
              Choose a Rep to view their priority store list
            </p>
          </div>
        ) : (
        <>
        {/* Search + Zero-coverage filter */}
        <div className="px-4 py-3 border-b border-adv-green-1 flex flex-wrap items-center gap-3">
          <input
            type="text"
            placeholder="Search stores, clients, chains..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full max-w-xs bg-cream border border-adv-green-1 rounded-lg px-3 py-1.5 text-sm text-adv-green-4 placeholder:text-adv-green-4/40 focus:outline-none focus:ring-2 focus:ring-adv-green-2 focus:border-transparent"
          />
          {zeroCoverageCount > 0 && (
            <button
              onClick={() => setShowZeroOnly(!showZeroOnly)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                showZeroOnly
                  ? "bg-adv-orange-3 text-white border-adv-orange-3"
                  : "bg-cream text-adv-orange-3 border-adv-orange-2 hover:bg-adv-orange-1"
              }`}
            >
              No Calls ({zeroCoverageCount})
            </button>
          )}
        </div>

        {storesLoading ? (
          <div className="p-8 text-center text-adv-green-4/50">Loading stores...</div>
        ) : storesError ? (
          <div className="p-8 text-center text-adv-orange-3">Failed to load stores</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-adv-green-4 text-cream border-b-[3px] border-adv-green-2">
                    <th className="px-3 py-3 font-semibold text-xs uppercase tracking-wider whitespace-nowrap text-left">
                      Store #
                    </th>
                    <th className={`text-left ${thClass}`} onClick={() => handleSort("storeName")}>
                      Store {sortIndicator("storeName")}
                    </th>
                    <th className="px-3 py-3 font-semibold text-xs uppercase tracking-wider whitespace-nowrap text-left">
                      City / State
                    </th>
                    <th className={`text-left ${thClass}`} onClick={() => handleSort("client")}>
                      Client {sortIndicator("client")}
                    </th>
                    <th className="px-3 py-3 font-semibold text-xs uppercase tracking-wider whitespace-nowrap text-left">
                      Chain
                    </th>
                    <th className={`text-right ${thClass}`} onClick={() => handleSort("coveragePct")}>
                      Coverage {sortIndicator("coveragePct")}
                    </th>
                    <th className={`text-right ${thClass}`} onClick={() => handleSort("revenuePct")}>
                      Revenue % {sortIndicator("revenuePct")}
                    </th>
                    <th className={`text-right ${thClass}`} onClick={() => handleSort("callsRemaining")}>
                      Calls Left {sortIndicator("callsRemaining")}
                    </th>
                    <th className={`text-right ${thClass}`} onClick={() => handleSort("revenueRemaining")}>
                      Rev Left {sortIndicator("revenueRemaining")}
                    </th>
                    <th className="px-3 py-3 font-semibold text-xs uppercase tracking-wider whitespace-nowrap text-center">
                      Dates
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sortedStores.map((store: PriorityStore, idx: number) => (
                    <tr
                      key={`${store.storeId}-${store.client}`}
                      className={`border-b border-adv-green-1 transition-colors ${
                        idx % 2 === 0 ? "bg-cream" : "bg-adv-green-1/10"
                      } hover:bg-adv-green-1/30`}
                    >
                      <td className="px-3 py-3 tabular-nums text-xs text-adv-green-4/70 whitespace-nowrap">
                        {store.storeNumber || store.storeId}
                      </td>
                      <td className="px-3 py-3 font-medium whitespace-nowrap">
                        {store.isZeroCoverage && (
                          <span className="inline-block mr-2 px-1.5 py-0.5 rounded text-[10px] font-bold bg-adv-orange-3 text-white">
                            NO CALLS
                          </span>
                        )}
                        {store.storeName || store.storeId}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap text-xs text-adv-green-4/70">
                        {store.city}{store.city && store.state ? ", " : ""}{store.state}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">{store.client}</td>
                      <td className="px-3 py-3 whitespace-nowrap text-xs text-adv-green-4/70">
                        {store.artsMasterChain}
                      </td>
                      <td className={`text-right px-3 py-3 tabular-nums font-semibold ${
                        store.coveragePct === 0 ? "text-adv-orange-3" :
                        store.coveragePct < 50 ? "text-adv-yellow-3" :
                        "text-adv-green-3"
                      }`}>
                        {formatPct(store.coveragePct)}
                      </td>
                      <td className="text-right px-3 py-3 tabular-nums">
                        {formatPct(store.revenuePct)}
                      </td>
                      <td className="text-right px-3 py-3 tabular-nums">
                        {formatNumber(store.callsRemaining)}
                      </td>
                      <td className="text-right px-3 py-3 tabular-nums font-semibold">
                        {formatUSD(store.revenueRemaining)}
                      </td>
                      <td className="text-center px-3 py-3 tabular-nums text-xs whitespace-nowrap">
                        {formatDateShort(store.startDate)} — {formatDateShort(store.endDate)}
                      </td>
                    </tr>
                  ))}
                  {sortedStores.length === 0 && (
                    <tr>
                      <td colSpan={10} className="px-4 py-8 text-center text-adv-green-4 opacity-50">
                        {search || showZeroOnly
                          ? "No stores matching the current filters."
                          : "No active projects found. Select a Rep from the filters above."}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-2 text-xs text-adv-green-4 opacity-50 border-t border-adv-green-1">
              {sortedStores.length} of {storeData?.stores.length || 0} store(s)
            </div>
          </>
        )}
        </>
        )}
      </div>
    </div>
  );
}
