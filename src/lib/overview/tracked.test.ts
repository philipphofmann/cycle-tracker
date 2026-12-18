import { describe, expect, it } from "vitest";
import { addDays } from "../core/dates";
import type { Period, Phase } from "../core/cycles";
import type { DayEntry } from "../core/model";
import { summarizeTracked, topPhase, trackedFrom } from "./tracked";

const START = "2026-01-01";
const periods = (n: number): Period[] => Array.from({ length: n }, (_, i) => { const s = addDays(START, i * 28); return { start: s, end: addDays(s, 4), length: 5 }; });
const entry = (date: string, ...tags: string[]): DayEntry => ({ date, tags, updatedAt: 0 });
const base = { labelOf: (id: string) => id, phaseOf: (): Phase => "luteal" as Phase };

describe("tracked tags", () => {
  it("starts the window at the 6th latest period", () => {
    expect(trackedFrom(periods(3), "2026-12-01")).toBeNull();
    expect(trackedFrom(periods(8), "2026-12-01")).toBe(addDays(START, 2 * 28));
  });
  it("needs two days", () => {
    const g = summarizeTracked([entry("2026-01-02", "mood.sad"), entry("2026-01-03", "mood.sad", "pain.cramps")], periods(2), { ...base, today: "2026-02-01" });
    expect(g).toHaveLength(1);
    expect(g[0].tags.map((t) => t.id)).toEqual(["mood.sad"]);
    expect(g[0].tags[0].days).toBe(2);
  });
  it("ignores days before the window and in the future", () => {
    const ps = periods(8);
    const old = entry(addDays(START, 3), "mood.sad");
    const g = summarizeTracked([old, entry(addDays(START, 60), "mood.sad"), entry("2026-12-31", "mood.sad")], ps, { ...base, today: "2026-12-01" });
    expect(g).toHaveLength(0);
  });
  it("picks the phase with most days and breaks ties by cycle order", () => {
    expect(topPhase({ luteal: 3, period: 1 })).toBe("luteal");
    expect(topPhase({ luteal: 2, follicular: 2 })).toBe("follicular");
    expect(topPhase({ unknown: 4 })).toBeNull();
  });
  it("groups by category, sorts by days, puts hidden groups last", () => {
    const es = [
      entry("2026-01-02", "mood.sad", "pain.cramps", "products.pad"), entry("2026-01-03", "mood.sad", "pain.cramps", "products.pad"),
      entry("2026-01-04", "pain.cramps", "custom.x"), entry("2026-01-05", "custom.x", "pain.headache"), entry("2026-01-06", "pain.headache"),
    ];
    const g = summarizeTracked(es, periods(2), {
      ...base, today: "2026-02-01", hidden: ["pain"],
      customTags: [{ id: "custom.x", label: "X", category: "mood", createdAt: 0 }],
    });
    expect(g.map((x) => x.category)).toEqual(["mood", "products", "pain"]);
    expect(g[0].tags.map((t) => t.id)).toEqual(["custom.x", "mood.sad"]);
    expect(g[2].tags.map((t) => t.id)).toEqual(["pain.cramps", "pain.headache"]);
  });
  it("lists a custom tag with an unknown category under other", () => {
    const es = [entry("2026-01-02", "custom.y"), entry("2026-01-03", "custom.y")];
    const g = summarizeTracked(es, periods(2), { ...base, today: "2026-02-01", customTags: [{ id: "custom.y", label: "Y", category: "gone", createdAt: 0 }] });
    expect(g[0].category).toBe("other");
  });
});
