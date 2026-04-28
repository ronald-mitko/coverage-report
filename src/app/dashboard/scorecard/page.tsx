import { Suspense } from "react";
import { ScorecardClient } from "./ScorecardClient";

export const metadata = {
  title: "Scorecard | Coverage & Revenue Dashboard",
};

/**
 * Syndicated Grocery Scorecard page.
 * Compares actual performance vs goals (2025 baselines + 5%)
 * across 5 weighted metrics with territory rankings.
 */
export default function ScorecardPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-adv-green-4 mb-4">
        Scorecard
      </h1>
      <Suspense fallback={null}>
        <ScorecardClient />
      </Suspense>
    </div>
  );
}
