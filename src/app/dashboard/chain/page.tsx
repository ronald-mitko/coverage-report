import { Suspense } from "react";
import { ChainClient } from "./ChainClient";

export const metadata = {
  title: "Chain View | Coverage & Revenue Dashboard",
};

/**
 * Chain View page.
 * Cross-hierarchy view grouped by ArtsMasterChain and ArtsChain.
 */
export default function ChainViewPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-adv-green-4 mb-4">Chain View</h1>
      <Suspense fallback={null}>
        <ChainClient />
      </Suspense>
    </div>
  );
}
