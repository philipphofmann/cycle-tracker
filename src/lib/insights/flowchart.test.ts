import { describe, expect, it } from "vitest";
import { flowRows, heaviestDay, painLevel } from "./flowchart";
import type { DayEntry, Flow } from "../core/model";

const e = (date: string, flow?: Flow, tags: string[] = [], intensity?: DayEntry["intensity"]): DayEntry => ({ date, flow, tags, intensity, updatedAt: 0 });
const cyc = (start: string) => ({ start, length: 28, periodLength: 5 });

describe("flow chart", () => {
  it("takes the highest pain intensity", () => {
    expect(painLevel(undefined)).toBeUndefined();
    expect(painLevel(e("2026-01-01", "light", ["mood.calm"]))).toBeUndefined();
    expect(painLevel(e("2026-01-01", "light", ["pain.cramps", "pain.headache"], { "pain.cramps": 2, "pain.headache": 3 }))).toBe(3);
    expect(painLevel(e("2026-01-01", undefined, ["pain.cramps"]))).toBe(1);
  });
  it("builds rows newest first with 8 cells", () => {
    const days = { "2026-02-01": e("2026-02-01", "heavy", ["pain.cramps"], { "pain.cramps": 2 }) };
    const rows = flowRows([cyc("2026-01-01"), cyc("2026-02-01")], days);
    expect(rows.map((r) => r.start)).toEqual(["2026-02-01", "2026-01-01"]);
    expect(rows[0].cells).toHaveLength(8);
    expect(rows[0].cells[0]).toMatchObject({ day: 1, flow: "heavy", pain: 2 });
    expect(rows[0].cells[7].date).toBe("2026-02-08");
  });
  it("finds the usual heaviest day", () => {
    const mk = (flows: Flow[]) => ({ start: "x", cells: flows.map((flow, i) => ({ day: i + 1, date: "", flow, tags: [] })) });
    const rows = [mk(["light", "heavy", "medium"]), mk(["medium", "heavy", "light"]), mk(["heavy", "medium", "light"])];
    expect(heaviestDay(rows)).toBe(2);
  });
  it("needs flow data in 3 cycles", () => {
    const mk = (flow?: Flow) => ({ start: "x", cells: [{ day: 1, date: "", flow, tags: [] }] });
    expect(heaviestDay([mk("heavy"), mk("light"), mk()])).toBeNull();
    expect(heaviestDay([mk("heavy"), mk("light"), mk("medium")])).toBe(1);
  });
});
