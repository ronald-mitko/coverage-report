import { Suspense } from "react";
import { ActionsClient } from "./ActionsClient";

export const metadata = {
  title: "Action Items | Coverage & Revenue Dashboard",
};

/**
 * Action Items page.
 * Surfaces clients whose coverage pace is behind their project timeline.
 */
export default function ActionsPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-adv-green-4 mb-4">Action Items</h1>
      <Suspense fallback={null}>
        <ActionsClient />
      </Suspense>
    </div>
  );
}
