import { describe, it, expect } from "vitest";
import { generateActionItems } from "@/calculations/action-items";

describe("generateActionItems", () => {
  it("returns empty array for inactive projects", () => {
    const items = generateActionItems("Store A", 30, false, false, 10000);
    expect(items).toHaveLength(0);
  });

  it("flags zero coverage on active project as critical", () => {
    const items = generateActionItems("Store A", 0, true, false, 5000);
    expect(items).toHaveLength(1);
    expect(items[0].type).toBe("zero_coverage");
    expect(items[0].severity).toBe("critical");
  });

  it("flags coverage below 50% as red flag", () => {
    const items = generateActionItems("Store A", 30, true, false, 1000);
    expect(items).toHaveLength(1);
    expect(items[0].type).toBe("red_flag");
    expect(items[0].severity).toBe("critical");
  });

  it("flags coverage 50-80% ending this cycle as warning", () => {
    const items = generateActionItems("Store A", 65, true, true, 1000);
    expect(items).toHaveLength(1);
    expect(items[0].type).toBe("warning");
    expect(items[0].severity).toBe("warning");
  });

  it("does not flag coverage 50-80% if not ending this cycle", () => {
    const items = generateActionItems("Store A", 65, true, false, 1000);
    expect(items).toHaveLength(0);
  });

  it("does not flag coverage above 80%", () => {
    const items = generateActionItems("Store A", 85, true, true, 1000);
    expect(items).toHaveLength(0);
  });

  it("adds revenue alert when remaining exceeds threshold and ending soon", () => {
    const items = generateActionItems("Store A", 85, true, true, 10000);
    expect(items).toHaveLength(1);
    expect(items[0].type).toBe("revenue_alert");
    expect(items[0].severity).toBe("warning");
  });

  it("generates both coverage warning and revenue alert when both apply", () => {
    const items = generateActionItems("Store A", 65, true, true, 10000);
    expect(items).toHaveLength(2);
    expect(items.map((i) => i.type)).toContain("warning");
    expect(items.map((i) => i.type)).toContain("revenue_alert");
  });

  it("zero coverage takes priority over red flag", () => {
    const items = generateActionItems("Store A", 0, true, true, 10000);
    const types = items.map((i) => i.type);
    expect(types).toContain("zero_coverage");
    expect(types).not.toContain("red_flag");
  });
});
