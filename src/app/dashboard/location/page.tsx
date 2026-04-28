import { Suspense } from "react";
import { LocationClient } from "./LocationClient";

export const metadata = {
  title: "Red Flags | Coverage & Revenue Dashboard",
};

/**
 * Location Compliance page.
 * Flags store calls where reps started/finished away from the store
 * or had location services turned off.
 */
export default function LocationPage() {
  return (
    <div>
      <h1 className="text-xl font-bold text-adv-green-4 mb-4">
        Red Flags
      </h1>
      <Suspense fallback={null}>
        <LocationClient />
      </Suspense>
    </div>
  );
}
