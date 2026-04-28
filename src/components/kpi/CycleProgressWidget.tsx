"use client";

import type { CycleInfo } from "@/utils/types";

/** Formats a date string to "Feb 8" style. */
function fmtDate(dateStr: string | undefined): string {
  if (!dateStr) return "\u2014";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return String(dateStr);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

interface CycleProgressWidgetProps {
  cycle: CycleInfo | undefined;
  isLoading: boolean;
}

/**
 * Displays the current cycle progress — cycle number, date range,
 * progress bar, week/days remaining.
 */
export function CycleProgressWidget({ cycle, isLoading }: CycleProgressWidgetProps) {
  if (isLoading) {
    return (
      <div className="bg-cream border border-adv-green-1 rounded-xl shadow-sm p-5 animate-pulse">
        <div className="h-4 bg-adv-green-4/10 rounded w-1/3 mb-3" />
        <div className="h-6 bg-adv-green-4/10 rounded w-full mb-2" />
        <div className="h-3 bg-adv-green-4/10 rounded w-1/2" />
      </div>
    );
  }

  if (!cycle) return null;

  const elapsed = Math.min(Number(cycle.pctElapsed) || 0, 100);

  return (
    <div className="bg-cream border border-adv-green-1 rounded-xl shadow-sm overflow-hidden">
      <div className="px-5 py-3 border-b border-adv-green-1">
        <h3 className="text-sm font-semibold text-adv-green-4">
          Cycle {cycle.cycleNumber}
        </h3>
        <p className="text-xs text-adv-green-4/50 mt-0.5">
          {fmtDate(cycle.startOfCycle)} — {fmtDate(cycle.endOfCycle)}
        </p>
      </div>
      <div className="p-5">
        {/* Progress bar */}
        <div className="relative h-4 bg-adv-green-4/10 rounded-full overflow-hidden mb-3">
          <div
            className="absolute inset-y-0 left-0 bg-adv-green-2 rounded-full transition-all"
            style={{ width: `${Math.max(elapsed, 2)}%` }}
          />
        </div>

        {/* Stats row */}
        <div className="flex items-center justify-between text-xs text-adv-green-4/70">
          <span>
            Week <span className="font-semibold text-adv-green-4">{cycle.weekOfCycle}</span> of {cycle.weeksInCycle}
          </span>
          <span>
            <span className="font-semibold text-adv-green-4">{elapsed.toFixed(0)}%</span> elapsed
          </span>
          <span>
            <span className="font-semibold text-adv-green-4">{cycle.daysRemaining}</span> days left
          </span>
        </div>
      </div>
    </div>
  );
}
