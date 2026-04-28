"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import type { TrendRow } from "@/utils/types";

interface TrendLineChartProps {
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
 * Line chart showing Coverage % and Revenue % trends over recent periods.
 * Uses Green 2 for coverage and Purple 2 for revenue lines.
 * Clicking a data point filters the dashboard to that period.
 */
export function TrendLineChart({ trend, title = "Period Trends", onPeriodClick }: TrendLineChartProps) {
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
    "Coverage %": Number((row.coverage_pct ?? 0).toFixed(1)),
    "Revenue %": Number((row.revenue_pct ?? 0).toFixed(1)),
  }));

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  function handleDotClick(payload: any) {
    if (onPeriodClick && payload?.rawPeriod) {
      onPeriodClick(payload.rawPeriod);
    }
  }

  return (
    <div className="bg-cream rounded-xl border border-adv-green-1 shadow-sm overflow-hidden">
      <div className="h-1 bg-gradient-to-r from-adv-green-2 to-adv-purple-2" />
      <div className="p-5">
        <h3 className="text-sm font-semibold text-adv-green-4 mb-3">{title}</h3>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart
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
              domain={[0, 100]}
              tickFormatter={(v: number) => `${v}%`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: "#FFF3E3",
                border: "1px solid #AFFFD7",
                borderRadius: 8,
                fontSize: 12,
              }}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              formatter={(value: any) => [`${Number(value).toFixed(1)}%`]}
            />
            <Legend
              wrapperStyle={{ fontSize: 12, paddingTop: 4 }}
              iconType="circle"
              iconSize={8}
            />
            <Line
              type="monotone"
              dataKey="Coverage %"
              stroke="#00C48D"
              strokeWidth={2.5}
              dot={{ r: 4, fill: "#00C48D", strokeWidth: 0 }}
              activeDot={onPeriodClick ? { r: 6, cursor: "pointer", onClick: (_e: unknown, payload: unknown) => handleDotClick((payload as { payload: unknown }).payload) } : { r: 6 }}
            />
            <Line
              type="monotone"
              dataKey="Revenue %"
              stroke="#AD96E9"
              strokeWidth={2.5}
              dot={{ r: 4, fill: "#AD96E9", strokeWidth: 0 }}
              activeDot={onPeriodClick ? { r: 6, cursor: "pointer", onClick: (_e: unknown, payload: unknown) => handleDotClick((payload as { payload: unknown }).payload) } : { r: 6 }}
            />
          </LineChart>
        </ResponsiveContainer>
        {onPeriodClick && (
          <p className="text-[10px] text-adv-green-4 opacity-40 mt-2">Click a point to filter by period</p>
        )}
      </div>
    </div>
  );
}
