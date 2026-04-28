"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { formatCountShort, formatNumber } from "@/utils/formatters";
import type { TrendRow } from "@/utils/types";

interface CallsTrendChartProps {
  trend: TrendRow[];
  title?: string;
  onPeriodClick?: (period: string) => void;
}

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

/**
 * Bar chart showing Completed Calls vs Target Calls trends by period.
 * Clicking a bar filters the dashboard to that period.
 */
export function CallsTrendChart({ trend, title = "Calls by Period", onPeriodClick }: CallsTrendChartProps) {
  if (!trend || trend.length === 0) {
    return (
      <div className="bg-cream rounded-xl border border-adv-green-1 p-5 flex items-center justify-center h-[280px]">
        <p className="text-adv-green-4/50 text-sm">No trend data available</p>
      </div>
    );
  }

  const chartData = trend.map((row) => ({
    period: formatPeriodLabel(row.period),
    rawPeriod: row.period,
    "Target Calls": row.client_frequency ?? 0,
    "Completed Calls": row.total_valid_calls ?? 0,
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function handleBarClick(entry: any) {
    if (onPeriodClick && entry?.rawPeriod) {
      onPeriodClick(entry.rawPeriod);
    }
  }

  return (
    <div className="bg-cream rounded-xl border border-adv-green-1 shadow-sm overflow-hidden">
      <div className="h-1 bg-gradient-to-r from-adv-green-2 to-adv-orange-2" />
      <div className="p-5">
        <h3 className="text-sm font-semibold text-adv-green-4 mb-3">{title}</h3>
        <ResponsiveContainer width="100%" height={220}>
          <BarChart
            data={chartData}
            margin={{ top: 5, right: 10, left: -10, bottom: 5 }}
            style={onPeriodClick ? { cursor: "pointer" } : undefined}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="#AFFFD7" opacity={0.5} />
            <XAxis
              dataKey="period"
              tick={{ fontSize: 11, fill: "#14332D" }}
              tickLine={false}
              axisLine={{ stroke: "#AFFFD7" }}
            />
            <YAxis
              tick={{ fontSize: 11, fill: "#14332D" }}
              tickLine={false}
              axisLine={{ stroke: "#AFFFD7" }}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              tickFormatter={(v: any) => formatCountShort(Number(v))}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#FFF3E3",
                border: "1px solid #AFFFD7",
                borderRadius: 8,
                fontSize: 12,
              }}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              formatter={(value: any) => [formatNumber(Number(value))]}
            />
            <Legend
              wrapperStyle={{ fontSize: 12, paddingTop: 4 }}
              iconType="rect"
              iconSize={10}
            />
            <Bar dataKey="Target Calls" fill="#AD96E9" radius={[3, 3, 0, 0]} onClick={onPeriodClick ? handleBarClick : undefined} className={onPeriodClick ? "cursor-pointer" : ""} />
            <Bar dataKey="Completed Calls" fill="#00C48D" radius={[3, 3, 0, 0]} onClick={onPeriodClick ? handleBarClick : undefined} className={onPeriodClick ? "cursor-pointer" : ""} />
          </BarChart>
        </ResponsiveContainer>
        {onPeriodClick && (
          <p className="text-[10px] text-adv-green-4 opacity-40 mt-2">Click a bar to filter by period</p>
        )}
      </div>
    </div>
  );
}
