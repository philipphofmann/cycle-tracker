import { describe, expect, it } from "vitest";
import { cardText } from "./ShareCard";

describe("cardText", () => {
  it("describes a normal day", () => {
    expect(cardText({ phase: "luteal", cycleDay: 21, daysUntilPeriod: 8 })).toEqual({ phase: "Luteal phase", day: "Day 21", until: "Period in 8 days" });
  });
  it("handles singular, today and late", () => {
    expect(cardText({ phase: "luteal", cycleDay: 28, daysUntilPeriod: 1 }).until).toBe("Period in 1 day");
    expect(cardText({ phase: "period", cycleDay: 1, daysUntilPeriod: 0 }).until).toBe("Period expected today");
    expect(cardText({ phase: "late", cycleDay: 33, daysUntilPeriod: -3 }).until).toBe("Period is 3 days late");
  });
  it("handles no data", () => {
    expect(cardText({ phase: "unknown", cycleDay: null, daysUntilPeriod: null })).toEqual({ phase: "No cycle yet", day: null, until: null });
  });
});
