// Demo data for screenshots and design work. Opens a separate database, so real data is never touched.
import { addDays, today } from "./core/dates";
import type { DayEntry, Flow } from "./core/model";

export const DEMO = new URLSearchParams(location.search).has("demo");
export const DB_NAME = DEMO ? "cycle-app-demo" : "cycle-app";

export function demoEntries(): DayEntry[] {
  const out: DayEntry[] = [];
  const lens = [29, 27, 30, 28, 31, 28];
  let start = addDays(today(), -lens.reduce((a, b) => a + b, 0) - 11);
  const flows: Flow[] = ["medium", "heavy", "heavy", "medium", "light"];
  const pick = <T,>(a: T[], i: number) => a[i % a.length];
  for (let c = 0; c <= lens.length; c++) {
    flows.forEach((flow, i) => out.push({ date: addDays(start, i), flow, tags: i < 2 ? ["pain.cramps", pick(["mood.sensitive", "energy.low"], c)] : [], updatedAt: 0 }));
    out.push({ date: addDays(start, 13), tags: ["discharge.egg_white", "sex.high_drive"], updatedAt: 0 });
    out.push({ date: addDays(start, 24), tags: ["body.bloating", "mood.irritable", "body.cravings"], updatedAt: 0 });
    if (c < lens.length) start = addDays(start, lens[c]);
  }
  return out;
}
