import { describe, expect, it } from "vitest";
import { addDays } from "../core/dates";
import type { Period } from "../core/cycles";
import type { DayEntry } from "../core/model";
import { buildPatterns, dayRange, lowerLabel, median, needMoreText, peakWindow, rowSentence, topSentences, typicalOvulationDay, isSymptomTag } from "./patterns";

const START = "2026-01-01";
const LEN = 28;
function periodsFor(n: number, len = 5, cycleLen = LEN): Period[] {
  return Array.from({ length: n }, (_, i) => { const s = addDays(START, i * cycleLen); return { start: s, end: addDays(s, len - 1), length: len }; });
}
function tagged(periods: Period[], plan: (cycle: number) => Record<number, string[]>): DayEntry[] {
  const out: DayEntry[] = [];
  periods.forEach((p, c) => {
    for (const [day, tags] of Object.entries(plan(c))) out.push({ date: addDays(p.start, +day - 1), tags, updatedAt: 0 });
  });
  return out;
}

describe("median", () => {
  it("handles empty, odd and even lists", () => {
    expect(median([])).toBeNull();
    expect(median([5, 3, 4])).toBe(4);
    expect(median([4, 5])).toBe(5);
  });
});

describe("buildPatterns", () => {
  it("needs two completed cycles", () => {
    const periods = periodsFor(2);
    const p = buildPatterns(tagged(periods, () => ({ 1: ["pain.cramps"] })), periods, { today: "2026-02-10" });
    expect(p.completed).toBe(1);
    expect(p.rows).toEqual([]);
    expect(needMoreText(1)).toBe("Symptom patterns need at least 2 completed cycles. You have 1 so far.");
  });

  it("counts completed cycles plus the current one", () => {
    const periods = periodsFor(4);
    const today = addDays(periods[3].start, 9);
    const entries = tagged(periods, () => ({ 1: ["pain.cramps"], 2: ["pain.cramps"] }));
    const p = buildPatterns(entries, periods, { today });
    expect(p.completed).toBe(3);
    expect(p.used).toBe(4);
    expect(p.reached[0]).toBe(4);
    expect(p.reached[9]).toBe(4);
    expect(p.reached[10]).toBe(3);
    const row = p.rows[0];
    expect(row.hits[0]).toBe(4);
    expect(row.share[0]).toBe(1);
    expect(row.share[10]).toBe(0);
    expect(p.periodLength).toBe(5);
  });

  it("ignores entries after today and skips excluded cycles", () => {
    const periods = periodsFor(5);
    const entries = tagged(periods, () => ({ 3: ["body.bloating"] }));
    const today = addDays(periods[4].start, 1);
    const p = buildPatterns(entries, periods, { today, excluded: [periods[1].start] });
    expect(p.completed).toBe(3);
    expect(p.used).toBe(4);
    expect(p.rows).toHaveLength(1);
    expect(p.rows[0].cycles).toBe(3);
    expect(p.rows[0].hits[2]).toBe(3);
    const none = buildPatterns(entries, periods, { today, excluded: [periods[1].start, periods[2].start, periods[3].start] });
    expect(none.completed).toBe(1);
    expect(none.rows).toEqual([]);
  });

  it("limits rows to 8 by frequency and drops non-symptoms", () => {
    const periods = periodsFor(4);
    const ids = Array.from({ length: 10 }, (_, i) => "custom.t" + i);
    const entries = tagged(periods, () => Object.fromEntries([...ids.map((id, i) => [i + 1, [id, "sex.protected", "discharge.none"]])]));
    entries.push({ date: periods[0].start, tags: ["custom.t9"], updatedAt: 0 });
    const p = buildPatterns(entries, periods, { today: addDays(periods[3].start, 20) });
    expect(p.rows).toHaveLength(8);
    expect(p.rows.every((r) => !r.id.startsWith("sex."))).toBe(true);
    expect(p.rows.some((r) => r.id === "discharge.none")).toBe(false);
    expect(isSymptomTag("pain.cramps")).toBe(true);
    expect(isSymptomTag("custom.x")).toBe(true);
    expect(isSymptomTag("meds.pill_taken")).toBe(false);
  });

  it("ignores days beyond day 35 and beyond a cycle's length", () => {
    const periods = periodsFor(3, 5, 40);
    const entries = tagged(periods, () => ({ 36: ["pain.cramps"], 2: ["pain.cramps"] }));
    const p = buildPatterns(entries, periods, { today: addDays(periods[2].start, 5) });
    expect(p.rows[0].total).toBe(3);
  });

  it("skips cycles over 90 days", () => {
    const periods: Period[] = [
      { start: "2026-01-01", end: "2026-01-05", length: 5 },
      { start: "2026-06-01", end: "2026-06-05", length: 5 },
      { start: "2026-06-29", end: "2026-07-03", length: 5 },
      { start: "2026-07-27", end: "2026-07-31", length: 5 },
    ];
    expect(buildPatterns([], periods, { today: "2026-08-02" }).completed).toBe(2);
  });
});

describe("sentences", () => {
  const periods = periodsFor(7);
  const today = addDays(periods[6].start, 10);
  // Cramps on days 1 and 2 in 5 of 6 completed cycles. Headache once.
  const entries = tagged(periods, (c) => {
    const o: Record<number, string[]> = {};
    if (c < 5) { o[1] = ["pain.cramps"]; o[2] = ["pain.cramps"]; }
    if (c === 2) o[8] = ["pain.headache"];
    return o;
  });
  const p = buildPatterns(entries, periods, { today });
  const label = (id: string) => (id === "pain.cramps" ? "Cramps" : "Headache");

  it("finds the window and counts cycles", () => {
    const w = peakWindow(p.rows[0], p.reached)!;
    expect(w).toEqual({ from: 1, to: 2, hit: 5, of: 7 });
    expect(rowSentence(p.rows[0], "Cramps", p.reached)).toBe("You logged cramps on day 1 to 2 in 5 of 7 cycles.");
  });

  it("gives a plain line for a tag without a repeating day", () => {
    const h = p.rows.find((r) => r.id === "pain.headache")!;
    expect(peakWindow(h, p.reached)).toBeNull();
    expect(rowSentence(h, "Headache", p.reached)).toBe("You logged headache in 1 of 7 cycles. No single day stands out yet.");
  });

  it("returns at most 3 sentences and only for real patterns", () => {
    const s = topSentences(p, label);
    expect(s).toHaveLength(1);
    expect(s[0].id).toBe("pain.cramps");
    const many = buildPatterns(tagged(periods, () => ({ 1: ["a.1", "a.2", "a.3", "a.4", "a.5"] })), periods, { today, include: () => true });
    expect(topSentences(many, (id) => id)).toHaveLength(3);
  });

  it("uses a single day and singular cycle", () => {
    expect(dayRange(4, 4)).toBe("day 4");
    expect(dayRange(1, 3)).toBe("day 1 to 3");
  });

  it("keeps acronyms upper case", () => {
    expect(lowerLabel("PMS")).toBe("PMS");
    expect(lowerLabel("Tender breasts")).toBe("tender breasts");
  });
});

describe("typicalOvulationDay", () => {
  it("uses the median of confirmed days", () => {
    const c = [
      { cycleStart: "2026-01-01", date: "2026-01-14" },
      { cycleStart: "2026-01-29", date: "2026-02-12" },
      { cycleStart: "2026-02-26", date: "2026-03-12" },
    ];
    expect(typicalOvulationDay(c, [], null)).toEqual({ day: 15, estimated: false });
    expect(typicalOvulationDay(c, ["2026-01-01", "2026-01-29", "2026-02-26"], null)).toBeNull();
  });
  it("falls back to an estimate", () => {
    expect(typicalOvulationDay([], [], { cycleLength: 28, luteal: 14 })).toEqual({ day: 14, estimated: true });
    expect(typicalOvulationDay([], [], { cycleLength: 50, luteal: 14 })).toBeNull();
  });
});
