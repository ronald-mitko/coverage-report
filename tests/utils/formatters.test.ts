import { describe, it, expect } from "vitest";
import { formatPct, formatUSD, formatNumber } from "@/utils/formatters";

describe("formatPct", () => {
  it("formats percentage with 1 decimal place", () => {
    expect(formatPct(75.456)).toBe("75.5%");
  });

  it("formats zero", () => {
    expect(formatPct(0)).toBe("0.0%");
  });

  it("formats 100%", () => {
    expect(formatPct(100)).toBe("100.0%");
  });

  it("formats over 100%", () => {
    expect(formatPct(120.3)).toBe("120.3%");
  });
});

describe("formatUSD", () => {
  it("formats dollar amount with commas and 2 decimals", () => {
    expect(formatUSD(1234.5)).toBe("$1,234.50");
  });

  it("formats zero", () => {
    expect(formatUSD(0)).toBe("$0.00");
  });

  it("formats large amounts", () => {
    expect(formatUSD(1234567.89)).toBe("$1,234,567.89");
  });
});

describe("formatNumber", () => {
  it("formats number with comma separators", () => {
    expect(formatNumber(12345)).toBe("12,345");
  });

  it("formats zero", () => {
    expect(formatNumber(0)).toBe("0");
  });

  it("formats large numbers", () => {
    expect(formatNumber(1234567)).toBe("1,234,567");
  });
});
