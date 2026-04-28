"use client";

import { useQuery } from "@tanstack/react-query";
import { useFilters } from "@/hooks/useFilters";

/** Maps team codes to friendly display labels. */
const TEAM_LABELS: Record<string, string> = {
  Core: "Syndicated Grocery",
  Walmart: "Walmart",
};

/**
 * Filter bar with styled dropdowns for Period, Client, Master Chain,
 * and hierarchy (DRO, ROM, RS). Fetches distinct values from API;
 * selections sync to URL params. Child dropdowns cascade from parent
 * selections (e.g. ROM list scoped by selected DRO).
 */
export function FilterBar() {
  const { filters, setFilter, clearFilters } = useFilters();

  const { data: periods } = useQuery<{ Period: string; period_text: string }[]>({
    queryKey: ["filters", "periods"],
    queryFn: () => fetch("/api/filters?type=periods").then((r) => r.json()),
  });

  const { data: clients } = useQuery<{ Client: string }[]>({
    queryKey: ["filters", "clients", filters.team],
    queryFn: () => {
      const url = filters.team
        ? `/api/filters?type=clients&team=${encodeURIComponent(filters.team)}`
        : "/api/filters?type=clients";
      return fetch(url).then((r) => r.json());
    },
  });

  const { data: masterChains } = useQuery<{ ArtsMasterChainName: string }[]>({
    queryKey: ["filters", "masterChains"],
    queryFn: () => fetch("/api/filters?type=masterChains").then((r) => r.json()),
  });

  const { data: teams } = useQuery<{ Team: string }[]>({
    queryKey: ["filters", "teams"],
    queryFn: () => fetch("/api/filters?type=teams").then((r) => r.json()),
  });

  // Hierarchy filters — each level cascades from its parent
  const { data: dros } = useQuery<{ DROName: string }[]>({
    queryKey: ["filters", "dros"],
    queryFn: () => fetch("/api/filters?type=dros").then((r) => r.json()),
  });

  const { data: roms } = useQuery<{ ROMName: string }[]>({
    queryKey: ["filters", "roms", filters.droName],
    queryFn: () => {
      const url = filters.droName
        ? `/api/filters?type=roms&parent=${encodeURIComponent(filters.droName)}`
        : "/api/filters?type=roms";
      return fetch(url).then((r) => r.json());
    },
  });

  const { data: rss } = useQuery<{ RSName: string }[]>({
    queryKey: ["filters", "rss", filters.droName, filters.romName],
    queryFn: () => {
      const params = new URLSearchParams({ type: "rss" });
      if (filters.droName) params.set("parent", filters.droName);
      if (filters.romName) params.set("parent2", filters.romName);
      return fetch(`/api/filters?${params}`).then((r) => r.json());
    },
  });

  const hasFilters =
    filters.period ||
    filters.client ||
    filters.artsMasterChain ||
    filters.droName ||
    filters.romName ||
    filters.rsName ||
    filters.team;

  const selectClass =
    "bg-cream border border-adv-green-1 rounded-lg px-3 py-2 text-sm text-adv-green-4 focus:outline-none focus:ring-2 focus:ring-adv-green-2 focus:border-transparent cursor-pointer shadow-sm hover:shadow transition-shadow appearance-none pr-8 bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%2212%22%20height%3D%2212%22%20viewBox%3D%220%200%2012%2012%22%3E%3Cpath%20fill%3D%22%2314332D%22%20d%3D%22M6%208L1%203h10z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:12px] bg-[right_8px_center] bg-no-repeat";

  /** When team changes, clear client selection (clients differ per MCC view). */
  function handleTeamChange(value: string | undefined) {
    setFilter("team", value);
    if (filters.client) setFilter("client", undefined);
  }

  /** When a parent hierarchy changes, clear child selections. */
  function handleDroChange(value: string | undefined) {
    setFilter("droName", value);
    if (filters.romName) setFilter("romName", undefined);
    if (filters.rsName) setFilter("rsName", undefined);
  }

  function handleRomChange(value: string | undefined) {
    setFilter("romName", value);
    if (filters.rsName) setFilter("rsName", undefined);
  }

  return (
    <div className="flex items-center gap-3 mb-6 flex-wrap bg-cream/50 border border-adv-green-1/50 rounded-xl p-3">
      <span className="text-xs font-semibold uppercase tracking-wider text-adv-green-4 opacity-50 mr-1">
        Filters
      </span>

      <select
        value={filters.period || ""}
        onChange={(e) => setFilter("period", e.target.value || undefined)}
        className={selectClass}
      >
        <option value="">Latest Period</option>
        {periods?.map((p) => (
          <option key={p.Period} value={String(p.Period)}>
            {p.period_text || String(p.Period)}
          </option>
        ))}
      </select>

      <select
        value={filters.team || ""}
        onChange={(e) => handleTeamChange(e.target.value || undefined)}
        className={selectClass}
      >
        <option value="">Syndicated Grocery (Default)</option>
        {teams?.map((t) => (
          <option key={t.Team} value={t.Team}>
            {TEAM_LABELS[t.Team] || t.Team}
          </option>
        ))}
      </select>

      {/* Hierarchy filters */}
      <span className="text-adv-green-1 opacity-60">|</span>

      <select
        value={filters.droName || ""}
        onChange={(e) => handleDroChange(e.target.value || undefined)}
        className={selectClass}
      >
        <option value="">All DROs</option>
        {dros?.map((d) => (
          <option key={d.DROName} value={d.DROName}>
            {d.DROName}
          </option>
        ))}
      </select>

      <select
        value={filters.romName || ""}
        onChange={(e) => handleRomChange(e.target.value || undefined)}
        className={selectClass}
      >
        <option value="">All ROMs</option>
        {roms?.map((r) => (
          <option key={r.ROMName} value={r.ROMName}>
            {r.ROMName}
          </option>
        ))}
      </select>

      <select
        value={filters.rsName || ""}
        onChange={(e) => setFilter("rsName", e.target.value || undefined)}
        className={selectClass}
      >
        <option value="">All RSs</option>
        {rss?.map((r) => (
          <option key={r.RSName} value={r.RSName}>
            {r.RSName}
          </option>
        ))}
      </select>

      {/* Data filters */}
      <span className="text-adv-green-1 opacity-60">|</span>

      <select
        value={filters.client || ""}
        onChange={(e) => setFilter("client", e.target.value || undefined)}
        className={selectClass}
      >
        <option value="">All Clients</option>
        {clients?.map((c) => (
          <option key={c.Client} value={c.Client}>
            {c.Client}
          </option>
        ))}
      </select>

      <select
        value={filters.artsMasterChain || ""}
        onChange={(e) => setFilter("artsMasterChain", e.target.value || undefined)}
        className={selectClass}
      >
        <option value="">All Master Chains</option>
        {masterChains?.map((m) => (
          <option key={m.ArtsMasterChainName} value={m.ArtsMasterChainName}>
            {m.ArtsMasterChainName}
          </option>
        ))}
      </select>

      {hasFilters && (
        <button
          onClick={clearFilters}
          className="px-3 py-1.5 text-xs font-medium bg-adv-orange-3/10 text-adv-orange-3 border border-adv-orange-3/30 rounded-lg hover:bg-adv-orange-3/20 transition-colors"
        >
          Clear All
        </button>
      )}
    </div>
  );
}
