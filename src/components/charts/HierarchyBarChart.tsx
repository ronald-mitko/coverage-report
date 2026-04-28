"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import type { CoverageHierarchyRow } from "@/utils/types";
import { formatUSDShort } from "@/utils/formatters";

interface HierarchyBarChartProps {
  rows: CoverageHierarchyRow[];
  levelLabel: string;
  /** Max number of items to show. Default 10. */
  limit?: number;
  /** Called when a bar is clicked with the full hierarchy name. */
  onBarClick?: (name: string) => void;
}

/**
 * Horizontal bar chart showing top hierarchy items by revenue remaining.
 * Bars colored by coverage threshold: green ≥80%, orange 50-80%, red <50%.
 * Brand-styled tooltip with USD formatting.
 */
export function HierarchyBarChart({
  rows,
  levelLabel,
  limit = 10,
  onBarClick,
}: HierarchyBarChartProps) {
  const sorted = [...rows]
    .sort((a, b) => (b.revenue_remaining || 0) - (a.revenue_remaining || 0))
    .slice(0, limit)
    .map((r) => ({
      name:
        r.hierarchy_name.length > 20
          ? r.hierarchy_name.slice(0, 18) + "…"
          : r.hierarchy_name,
      fullName: r.hierarchy_name,
      revenue_remaining: r.revenue_remaining || 0,
      coverage_pct: r.coverage_pct || 0,
    }));

  if (sorted.length === 0) return null;

  function barColor(coveragePct: number) {
    if (coveragePct >= 80) return "#00C48D";
    if (coveragePct >= 50) return "#FFB653";
    return "#FF9527";
  }

  return (
    <div className="bg-cream border border-adv-green-1 rounded-xl p-5 shadow-sm">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-adv-green-4 opacity-60 mb-4">
        Top {levelLabel}s by Revenue Remaining
      </h3>
      <div style={{ width: "100%", height: sorted.length * 40 + 40 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={sorted}
            layout="vertical"
            margin={{ top: 0, right: 12, left: 4, bottom: 0 }}
            style={onBarClick ? { cursor: "pointer" } : undefined}
          >
            <XAxis
              type="number"
              tickFormatter={(v: number) => formatUSDShort(v)}
              tick={{ fill: "#14332D", fontSize: 11 }}
              axisLine={{ stroke: "#AFFFD7" }}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey="name"
              width={140}
              tick={{ fill: "#14332D", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              formatter={(value: any) => [`$${Number(value).toLocaleString()}`, "Revenue Remaining"]}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              labelFormatter={(label: any, payload: any) =>
                payload?.[0]?.payload?.fullName || label
              }
              contentStyle={{
                backgroundColor: "#FFF3E3",
                border: "1px solid #AFFFD7",
                borderRadius: 8,
                fontSize: 12,
              }}
            />
            <Bar
              dataKey="revenue_remaining"
              radius={[0, 4, 4, 0]}
              barSize={24}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              onClick={onBarClick ? (entry: any) => { if (entry?.fullName) onBarClick(entry.fullName); } : undefined}
              className={onBarClick ? "cursor-pointer" : ""}
            >
              {sorted.map((entry, index) => (
                <Cell key={index} fill={barColor(entry.coverage_pct)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-[10px] text-adv-green-4 opacity-40 mt-2">
        Bar color: green = ≥80% coverage, orange = 50-80%, red = &lt;50%
        {onBarClick && " · Click a bar to filter"}
      </p>
    </div>
  );
}
