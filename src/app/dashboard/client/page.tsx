import { Suspense } from "react";
import { ClientViewClient } from "./ClientViewClient";

export const metadata = {
  title: "Client View | Coverage & Revenue Dashboard",
};

/**
 * Client View page.
 * Cross-hierarchy view grouped by Client, with coverage and revenue metrics.
 */
export default function ClientViewPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-adv-green-4 mb-4">Client View</h1>
      <Suspense fallback={null}>
        <ClientViewClient />
      </Suspense>
    </div>
  );
}
