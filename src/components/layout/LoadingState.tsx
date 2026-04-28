/**
 * Full-page loading state with branded spinner and message.
 * Shown during initial Fabric data fetch (~10s on first load).
 */
export function LoadingState({ message }: { message?: string }) {
  return (
    <div className="space-y-6">
      {/* Loading banner */}
      <div className="flex items-center gap-4 bg-cream border border-adv-green-1 rounded-lg px-5 py-4">
        <div className="relative h-8 w-8 shrink-0">
          <div className="absolute inset-0 rounded-full border-[3px] border-adv-green-1" />
          <div className="absolute inset-0 rounded-full border-[3px] border-transparent border-t-adv-green-2 animate-spin" />
        </div>
        <div>
          <p className="text-sm font-semibold text-adv-green-4">
            {message || "Loading data from Fabric..."}
          </p>
          <p className="text-xs text-adv-green-4 opacity-50 mt-0.5">
            First load may take a few seconds
          </p>
        </div>
      </div>

      {/* KPI skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="bg-cream border border-adv-green-1 rounded-lg p-5 animate-pulse"
          >
            <div className="h-3 bg-adv-green-1 rounded w-20 mb-3" />
            <div className="h-7 bg-adv-green-1 rounded w-28 mb-2" />
            <div className="h-2 bg-adv-green-1 rounded w-36" />
          </div>
        ))}
      </div>

      {/* Table skeleton */}
      <div className="bg-cream border border-adv-green-1 rounded-lg overflow-hidden">
        <div className="h-11 bg-adv-green-4/80 animate-pulse" />
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="flex gap-4 px-4 py-3 border-b border-adv-green-1 animate-pulse"
            style={{ animationDelay: `${i * 150}ms` }}
          >
            <div className="h-4 bg-adv-green-1 rounded w-32" />
            <div className="h-4 bg-adv-green-1 rounded w-16 ml-auto" />
            <div className="h-4 bg-adv-green-1 rounded w-16" />
            <div className="h-4 bg-adv-green-1 rounded w-20" />
            <div className="h-4 bg-adv-green-1 rounded w-20" />
            <div className="h-4 bg-adv-green-1 rounded w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}
