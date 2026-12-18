import { describe, expect, it } from "vitest";
import { checkHealth, checksFor, usableCycles, type HealthInput } from "./health";
import { addDays } from "../core/dates";
import { deriveCycles, derivePeriods } from "../core/cycles";
import type { DayEntry } from "../core/model";

interface Spec { length: number; period?: number; heavy?: number; spot?: boolean }

const BANNED = new RegExp("[:;()" + String.fromCharCode(8212) + "]");

/** Builds entries from cycle specs. A final period closes the last cycle. */
function build(specs: Spec[], over: Partial<HealthInput> = {}): HealthInput {
  const entries: DayEntry[] = [];
  let s = "2026-01-01";
  const put = (date: string, flow: DayEntry["flow"]) => entries.push({ date, flow, tags: [], updatedAt: 0 });
  const all = [...specs, { length: 28 }];
  for (const sp of all) {
    const plen = sp.period ?? 5;
    for (let i = 0; i < plen; i++) put(addDays(s, i), i < (sp.heavy ?? 0) ? "heavy" : "medium");
    if (sp.spot) put(addDays(s, 14), "spotting");
    s = addDays(s, sp.length);
  }
  const periods = derivePeriods(entries);
  return { entries, periods, cycles: deriveCycles(periods), excluded: [], today: addDays(s, -20), mode: "track", pregnant: false, ...over };
}
const regular = (n: number): Spec[] => Array.from({ length: n }, () => ({ length: 28 }));
const ids = (r: ReturnType<typeof checkHealth>) => (r.status === "notes" ? r.notes.map((x) => x.id) : []);

describe("health notes", () => {
  it("asks for more cycles below 3", () => {
    expect(checkHealth(build(regular(2)))).toMatchObject({ status: "needs-more", have: 2, need: 1 });
  });
  it("shows one calm line when all checks pass", () => {
    expect(checkHealth(build(regular(6)))).toMatchObject({ status: "ok", checked: 6, line: "Your cycles are within the usual range." });
  });
  it("accepts the edges of the usual range", () => {
    expect(checkHealth(build([{ length: 30 }, { length: 38 }, { length: 33 }, { length: 36 }])).status).toBe("ok");
    expect(checkHealth(build([{ length: 24 }, { length: 28 }, { length: 30 }])).status).toBe("ok");
  });
  it("flags recurring cycle lengths outside 24 to 38 days", () => {
    expect(ids(checkHealth(build([{ length: 22 }, { length: 23 }, { length: 25 }, { length: 24 }])))).toContain("length");
  });
  it("ignores one odd cycle that is not the latest", () => {
    expect(ids(checkHealth(build([{ length: 39 }, { length: 33 }, { length: 33 }, { length: 33 }])))).not.toContain("length");
  });
  it("flags the latest odd cycle", () => {
    expect(ids(checkHealth(build([{ length: 30 }, { length: 31 }, { length: 32 }, { length: 39 }])))).toContain("length");
  });
  it("flags a spread above 9 days and not 9", () => {
    expect(ids(checkHealth(build([{ length: 26 }, { length: 36 }, { length: 30 }])))).toEqual(["spread"]);
    expect(checkHealth(build([{ length: 27 }, { length: 36 }, { length: 30 }])).status).toBe("ok");
  });
  it("flags periods longer than 8 days", () => {
    expect(ids(checkHealth(build([{ length: 30, period: 9 }, { length: 30, period: 10 }, { length: 30 }, { length: 30 }])))).toEqual(["duration"]);
    expect(checkHealth(build([{ length: 30, period: 8 }, { length: 30, period: 8 }, { length: 30 }])).status).toBe("ok");
  });
  it("flags no period for 90 days or more", () => {
    const input = build(regular(4));
    const last = input.periods[input.periods.length - 1].start;
    expect(checkHealth({ ...input, today: addDays(last, 89) }).status).toBe("ok");
    expect(ids(checkHealth({ ...input, today: addDays(last, 90) }))).toEqual(["gap"]);
  });
  it("flags many heavy days in many periods", () => {
    expect(ids(checkHealth(build([{ length: 28, heavy: 4 }, { length: 28, heavy: 5 }, { length: 28 }, { length: 28 }])))).toEqual(["heavy"]);
    expect(checkHealth(build([{ length: 28, heavy: 4 }, { length: 28 }, { length: 28 }, { length: 28 }])).status).toBe("ok");
    expect(checkHealth(build([{ length: 28, heavy: 3 }, { length: 28, heavy: 3 }, { length: 28 }])).status).toBe("ok");
  });
  it("flags spotting between periods in many cycles", () => {
    expect(ids(checkHealth(build([{ length: 28, spot: true }, { length: 28, spot: true }, { length: 28 }, { length: 28 }])))).toEqual(["spotting"]);
    expect(checkHealth(build([{ length: 28, spot: true }, { length: 28 }, { length: 28 }, { length: 28 }])).status).toBe("ok");
  });
  it("does not count spotting next to a period", () => {
    const input = build(regular(4));
    const extra: DayEntry[] = input.periods.slice(0, 4).map((p) => ({ date: addDays(p.end, 2), flow: "spotting" as const, tags: [], updatedAt: 0 }));
    expect(checkHealth({ ...input, entries: [...input.entries, ...extra] }).status).toBe("ok");
  });
  it("leaves out excluded cycles", () => {
    const input = build([{ length: 50 }, { length: 28 }, { length: 28 }, { length: 28 }]);
    expect(checkHealth(input).status).toBe("notes");
    expect(checkHealth({ ...input, excluded: [input.cycles[0].start] }).status).toBe("ok");
    expect(checkHealth({ ...input, cycles: input.cycles.slice(0, 3), excluded: [input.cycles[0].start] }).status).toBe("needs-more");
  });
  it("checks only the last 12 cycles", () => {
    const input = build([{ length: 50 }, ...regular(12)]);
    expect(usableCycles(input.cycles, []).length).toBe(12);
    expect(checkHealth(input)).toMatchObject({ status: "ok", checked: 12 });
  });
  it("hides every check during pregnancy", () => {
    expect(checksFor("pregnancy", true)).toEqual([]);
    expect(checkHealth({ ...build(regular(5)), pregnant: true, mode: "pregnancy" }).status).toBe("hidden");
  });
  it("runs all checks in pregnancy mode without a pregnancy set up", () => {
    expect(checksFor("pregnancy", false)).toHaveLength(6);
  });
  it("skips length and gap checks in perimenopause", () => {
    const uneven = build([{ length: 20 }, { length: 60 }, { length: 35 }, { length: 28 }]);
    const last = uneven.periods[uneven.periods.length - 1].start;
    const r = checkHealth({ ...uneven, mode: "perimenopause", today: addDays(last, 120) });
    expect(r.status).toBe("ok");
    expect(r.status === "ok" && r.adapted).toMatch(/perimenopause/);
    expect(checksFor("perimenopause", false)).not.toContain("gap");
  });
  it("keeps heavy flow checks in perimenopause", () => {
    expect(ids(checkHealth(build([{ length: 28, heavy: 5 }, { length: 28, heavy: 5 }, { length: 28 }], { mode: "perimenopause" })))).toEqual(["heavy"]);
  });
  it("writes notes without banned punctuation or diagnoses", () => {
    const input = build([{ length: 20, period: 10, heavy: 5, spot: true }, { length: 20, period: 10, heavy: 5, spot: true }, { length: 50, period: 10, heavy: 5, spot: true }]);
    const r = checkHealth({ ...input, today: addDays(input.periods[input.periods.length - 1].start, 95) });
    expect(ids(r).sort()).toEqual(["duration", "gap", "heavy", "length", "spotting", "spread"]);
    if (r.status !== "notes") return;
    for (const note of r.notes) {
      const s = [note.title, note.text, note.doctor].join(" ");
      expect(s).not.toMatch(BANNED);
      expect(s).not.toMatch(/pcos|endometriosis|fibroid|thyroid|cancer/i);
    }
  });
});
