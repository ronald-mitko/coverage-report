import { describe, it, expect } from "vitest";
import {
  calculateRevenuePct,
  calculateRevenueRemaining,
} from "@/calculations/revenue";

describe("calculateRevenuePct", () => {
  it("returns correct dollar-weighted percentage", () => {
    expect(calculateRevenuePct(500, 1000)).toBe(50);
  });

  it("returns 0 when target revenue is 0", () => {
    expect(calculateRevenuePct(500, 0)).toBe(0);
  });

  it("returns 100 when fully completed", () => {
    expect(calculateRevenuePct(1000, 1000)).toBe(100);
  });

  it("handles over-completion", () => {
    expect(calculateRevenuePct(1200, 1000)).toBe(120);
  });
});

describe("calculateRevenueRemaining", () => {
  it("calculates remaining revenue opportunity", () => {
    // 100 target - 60 completed = 40 remaining * $15 rate = $600
    expect(calculateRevenueRemaining(100, 60, 15)).toBe(600);
  });

  it("returns 0 when all calls completed", () => {
    expect(calculateRevenueRemaining(100, 100, 15)).toBe(0);
  });

  it("returns 0 when over-completed (no negative revenue)", () => {
    expect(calculateRevenueRemaining(100, 120, 15)).toBe(0);
  });

  it("handles zero rate", () => {
    expect(calculateRevenueRemaining(100, 50, 0)).toBe(0);
  });

  it("calculates full revenue when no calls made", () => {
    expect(calculateRevenueRemaining(100, 0, 10)).toBe(1000);
  });
});
