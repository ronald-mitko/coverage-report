import { Suspense } from "react";
import { RomClient } from "./RomClient";

export const metadata = {
  title: "ROM View | Coverage & Revenue Dashboard",
};

/**
 * ROM View page.
 * RS breakdown under selected ROM (or all ROMs under a DRO).
 */
export default function RomViewPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-adv-green-4 mb-4">ROM View</h1>
      <Suspense fallback={null}>
        <RomClient />
      </Suspense>
    </div>
  );
}
