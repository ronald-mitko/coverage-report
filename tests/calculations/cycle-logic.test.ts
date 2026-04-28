import { describe, it, expect } from "vitest";
import {
  isActiveProject,
  calculateRolloverCalls,
  isWithinCycle,
} from "@/calculations/cycle-logic";

describe("isActiveProject", () => {
  it("returns true when reference date is between start and end", () => {
    expect(
      isActiveProject(
        new Date("2026-01-01"),
        new Date("2026-03-31"),
        new Date("2026-02-19")
      )
    ).toBe(true);
  });

  it("returns true on start date", () => {
    expect(
      isActiveProject(
        new Date("2026-02-19"),
        new Date("2026-03-31"),
        new Date("2026-02-19")
      )
    ).toBe(true);
  });

  it("returns true on end date", () => {
    expect(
      isActiveProject(
        new Date("2026-01-01"),
        new Date("2026-02-19"),
        new Date("2026-02-19")
      )
    ).toBe(true);
  });

  it("returns false when reference date is before start", () => {
    expect(
      isActiveProject(
        new Date("2026-03-01"),
        new Date("2026-03-31"),
        new Date("2026-02-19")
      )
    ).toBe(false);
  });

  it("returns false when reference date is after end", () => {
    expect(
      isActiveProject(
        new Date("2026-01-01"),
        new Date("2026-02-18"),
        new Date("2026-02-19")
      )
    ).toBe(false);
  });
});

describe("calculateRolloverCalls", () => {
  it("returns remaining calls when under target", () => {
    expect(calculateRolloverCalls(100, 60)).toBe(40);
  });

  it("returns 0 when target met", () => {
    expect(calculateRolloverCalls(100, 100)).toBe(0);
  });

  it("returns 0 when over target (no negative rollover)", () => {
    expect(calculateRolloverCalls(100, 120)).toBe(0);
  });
});

describe("isWithinCycle", () => {
  it("returns true when date is within cycle", () => {
    expect(
      isWithinCycle(
        new Date("2026-02-15"),
        new Date("2026-02-01"),
        new Date("2026-02-28")
      )
    ).toBe(true);
  });

  it("returns true on cycle start date", () => {
    expect(
      isWithinCycle(
        new Date("2026-02-01"),
        new Date("2026-02-01"),
        new Date("2026-02-28")
      )
    ).toBe(true);
  });

  it("returns true on cycle end date", () => {
    expect(
      isWithinCycle(
        new Date("2026-02-28"),
        new Date("2026-02-01"),
        new Date("2026-02-28")
      )
    ).toBe(true);
  });

  it("returns false when date is before cycle", () => {
    expect(
      isWithinCycle(
        new Date("2026-01-31"),
        new Date("2026-02-01"),
        new Date("2026-02-28")
      )
    ).toBe(false);
  });

  it("returns false when date is after cycle", () => {
    expect(
      isWithinCycle(
        new Date("2026-03-01"),
        new Date("2026-02-01"),
        new Date("2026-02-28")
      )
    ).toBe(false);
  });
});
