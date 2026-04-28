import { Suspense } from "react";
import { RsClient } from "./RsClient";

export const metadata = {
  title: "RS View | Coverage & Revenue Dashboard",
};

/**
 * RS View page.
 * Rep (RSM) breakdown under selected RS.
 */
export default function RsViewPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-adv-green-4 mb-4">RS View</h1>
      <Suspense fallback={null}>
        <RsClient />
      </Suspense>
    </div>
  );
}
