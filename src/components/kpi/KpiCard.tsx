interface KpiCardProps {
  label: string;
  value: string;
  subtitle?: string;
  trend?: "positive" | "negative" | "neutral";
  /** Optional 0-100 value to show a ring progress indicator. */
  progress?: number;
}

/**
 * Single KPI metric card following brand guidelines.
 * KPI numbers in Green 3 bold, Green 2 accent gradient top border.
 * Includes trend arrow, optional progress ring, and subtitle.
 */
export function KpiCard({ label, value, subtitle, trend, progress }: KpiCardProps) {
  const trendArrow =
    trend === "positive" ? "\u2191" : trend === "negative" ? "\u2193" : "";
  const trendColor =
    trend === "positive"
      ? "text-adv-green-2"
      : trend === "negative"
        ? "text-adv-orange-3"
        : "text-adv-green-4 opacity-60";

  const ringSize = 44;
  const strokeWidth = 4;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    progress !== undefined
      ? circumference - (Math.min(100, progress) / 100) * circumference
      : circumference;

  function ringColor(pct: number) {
    if (pct >= 80) return "stroke-adv-green-2";
    if (pct >= 50) return "stroke-adv-orange-2";
    return "stroke-adv-orange-3";
  }

  return (
    <div className="bg-cream border border-adv-green-1 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-adv-green-2 to-adv-green-1" />
      <div className="flex items-start justify-between mt-1">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-adv-green-4 opacity-60">
            {label}
          </p>
          <div className="flex items-baseline gap-2 mt-2">
            <p className="text-3xl font-bold text-adv-green-3 leading-none">{value}</p>
            {trendArrow && (
              <span className={`text-lg font-bold ${trendColor}`}>{trendArrow}</span>
            )}
          </div>
          {subtitle && (
            <p className={`text-xs mt-2 ${trendColor}`}>{subtitle}</p>
          )}
        </div>
        {progress !== undefined && (
          <div className="shrink-0 ml-3">
            <svg width={ringSize} height={ringSize} className="-rotate-90">
              <circle cx={ringSize / 2} cy={ringSize / 2} r={radius} fill="none" strokeWidth={strokeWidth} className="stroke-adv-green-1" />
              <circle cx={ringSize / 2} cy={ringSize / 2} r={radius} fill="none" strokeWidth={strokeWidth} strokeLinecap="round" strokeDasharray={circumference} strokeDashoffset={strokeDashoffset} className={`${ringColor(progress)} transition-all duration-700`} />
            </svg>
          </div>
        )}
      </div>
    </div>
  );
}
