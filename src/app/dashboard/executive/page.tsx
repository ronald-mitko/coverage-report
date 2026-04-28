import { Suspense } from "react";
import { ExecutiveClient } from "./ExecutiveClient";

export const metadata = {
  title: "Executive Summary | Coverage & Revenue Dashboard",
};

/**
 * Executive Summary page (DRO Level).
 * Top-line KPIs, DRO hierarchy table with ROM drill-down, filter bar.
 */
export default function ExecutiveSummaryPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-adv-green-4 mb-4">
        Executive Summary
      </h1>
      <Suspense fallback={null}>
        <ExecutiveClient />
      </Suspense>
    </div>
  );
}
