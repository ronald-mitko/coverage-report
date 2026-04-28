"use client";

import type { InsightResponse } from "@/utils/types";

interface InsightsPanelProps {
  data: InsightResponse | undefined;
  isLoading: boolean;
  error: unknown;
}

/** Shimmer skeleton for the loading state. */
function InsightsSkeleton() {
  return (
    <div className="animate-pulse space-y-3">
      <div className="h-4 bg-adv-green-4/10 rounded w-3/4" />
      <div className="h-4 bg-adv-green-4/10 rounded w-1/2" />
      <div className="space-y-2 mt-3">
        <div className="h-3 bg-adv-green-4/10 rounded w-5/6" />
        <div className="h-3 bg-adv-green-4/10 rounded w-4/6" />
        <div className="h-3 bg-adv-green-4/10 rounded w-5/6" />
      </div>
    </div>
  );
}

/**
 * AI Insights panel — displays Claude-generated analysis.
 * Shows a summary sentence and supporting bullet points.
 */
export function InsightsPanel({ data, isLoading, error }: InsightsPanelProps) {
  // Don't render at all if there was an error (graceful degradation)
  if (error && !data) return null;

  return (
    <div className="bg-cream border border-adv-green-1 rounded-xl shadow-sm overflow-hidden mb-6">
      <div className="flex items-center gap-2 px-5 py-3 border-b border-adv-green-1">
        <svg className="w-5 h-5 text-adv-green-2" viewBox="0 0 20 20" fill="currentColor">
          <path d="M10 1a1 1 0 011 1v1.323l3.954 1.582 1.599-.547a1 1 0 01.64 1.894l-1.04.356a6.004 6.004 0 01-1.23 2.97l.96.96a1 1 0 01-1.414 1.413l-.957-.956a6.007 6.007 0 01-2.968 1.236l-.357 1.04a1 1 0 11-1.894-.64l.548-1.6L7.323 12H6a6 6 0 010-12h4zm-4 6a4 4 0 104 4H6a4 4 0 010-4z" />
        </svg>
        <h3 className="text-sm font-semibold text-adv-green-4">
          AI Insights
        </h3>
        <span className="text-[10px] text-adv-green-4/40 ml-auto">
          Powered by Claude
        </span>
      </div>

      <div className="px-5 py-4">
        {isLoading ? (
          <InsightsSkeleton />
        ) : data ? (
          <div>
            <p className="text-sm font-medium text-adv-green-4 leading-relaxed">
              {data.summary}
            </p>
            {data.bullets.length > 0 && (
              <ul className="mt-3 space-y-1.5">
                {data.bullets.map((bullet, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-sm text-adv-green-4/80"
                  >
                    <span className="text-adv-green-2 mt-0.5 shrink-0">
                      &bull;
                    </span>
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
