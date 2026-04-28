import { Suspense } from "react";
import { RepClient } from "./RepClient";

export const metadata = {
  title: "Rep View | Coverage & Revenue Dashboard",
};

/**
 * Rep View page (RSM).
 * Personal KPIs and priority store list for selected Rep.
 */
export default function RepViewPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-adv-green-4 mb-4">Rep View</h1>
      <Suspense fallback={null}>
        <RepClient />
      </Suspense>
    </div>
  );
}
