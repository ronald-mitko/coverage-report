import { describe, it, expect } from "vitest";
import { calculateCoveragePct } from "@/calculations/coverage";

describe("calculateCoveragePct", () => {
  it("returns correct percentage for normal values", () => {
    expect(calculateCoveragePct(75, 100)).toBe(75);
  });

  it("returns 0 when clientFrequency is 0", () => {
    expect(calculateCoveragePct(10, 0)).toBe(0);
  });

  it("returns 100 when all calls completed", () => {
    expect(calculateCoveragePct(100, 100)).toBe(100);
  });

  it("handles over-coverage (more calls than target)", () => {
    expect(calculateCoveragePct(120, 100)).toBe(120);
  });

  it("returns 0 when no calls made", () => {
    expect(calculateCoveragePct(0, 100)).toBe(0);
  });

  it("handles fractional percentages", () => {
    expect(calculateCoveragePct(1, 3)).toBeCloseTo(33.333, 2);
  });
});
