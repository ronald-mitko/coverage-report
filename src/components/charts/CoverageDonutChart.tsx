"use client";

import { PieChart, Pie, Cell, ResponsiveContainer } from "recharts";
import type { SummaryQueryRow } from "@/utils/types";
import { formatPct } from "@/utils/formatters";

interface CoverageDonutChartProps {
  summary: SummaryQueryRow;
}

/**
 * Side-by-side donut charts for Coverage % and Revenue %.
 * Green 2 for completed, Green 1 for remaining gap.
 * Center label shows the percentage value.
 */
export function CoverageDonutChart({ summary }: CoverageDonutChartProps) {
  const coverage = summary.coverage_pct || 0;
  const revenue = summary.revenue_pct || 0;

  return (
    <div className="bg-cream border border-adv-green-1 rounded-xl p-5 shadow-sm">
      <h3 className="text-sm font-semibold uppercase tracking-wider text-adv-green-4 opacity-60 mb-4">
        Overall Performance
      </h3>
      <div className="grid grid-cols-2 gap-4">
        <DonutRing label="Coverage" pct={coverage} />
        <DonutRing label="Revenue" pct={revenue} />
      </div>
    </div>
  );
}

function DonutRing({ label, pct }: { label: string; pct: number }) {
  const clamped = Math.min(100, Math.max(0, pct));
  const data = [
    { name: "Completed", value: clamped },
    { name: "Remaining", value: 100 - clamped },
  ];

  const fillColor = clamped >= 80 ? "#00C48D" : clamped >= 50 ? "#FFB653" : "#FF9527";

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-32 h-32">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="50%"
              innerRadius={38}
              outerRadius={56}
              startAngle={90}
              endAngle={-270}
              dataKey="value"
              stroke="none"
            >
              <Cell fill={fillColor} />
              <Cell fill="#AFFFD7" />
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="absolute inset-0 flex items-center justify-center">
          <span className="text-xl font-bold text-adv-green-3">
            {formatPct(pct)}
          </span>
        </div>
      </div>
      <p className="text-xs font-medium text-adv-green-4 mt-1">{label}</p>
    </div>
  );
}
