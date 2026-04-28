import { Suspense } from "react";
import { AttentionClient } from "./AttentionClient";

export const metadata = {
  title: "Client Attention | Coverage & Revenue Dashboard",
};

/**
 * Client Attention page.
 * Surfaces clients with significant drops in revenue and calls between periods.
 */
export default function AttentionPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-adv-green-4 mb-4">Client Attention</h1>
      <Suspense fallback={null}>
        <AttentionClient />
      </Suspense>
    </div>
  );
}
