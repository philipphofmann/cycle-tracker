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
    flows.forEach((flow, i) => out.push({ date: addDays(start, i), flow, tags: i < 2 ? ["pain.cramps", pick(["mood.sensitive", "energy.low"], c)] : [], intensity: i < 2 ? { "pain.cramps": ((c + i) % 3 + 1) as 1 | 2 | 3 } : undefined, updatedAt: 0 }));
    out.push({ date: addDays(start, 13), tags: ["discharge.egg_white", "sex.high_drive", "pain.ovulation"], updatedAt: 0 });
    out.push({ date: addDays(start, 12), tags: ["body.bloating"], updatedAt: 0 });
    out.push({ date: addDays(start, 14), tags: ["energy.low"], updatedAt: 0 });
    out.push({ date: addDays(start, 24), tags: ["body.bloating", "mood.irritable", "body.cravings"], updatedAt: 0 });
    // Mood, energy and sleep across the cycle, so the phase trends have something to show.
    for (const d of [6, 8, 10]) out.push({ date: addDays(start, d), tags: [pick(["mood.happy", "mood.calm"], c + d), "energy.high", "sleep.good"], updatedAt: 0 });
    for (const d of [20, 22, 26]) out.push({ date: addDays(start, d), tags: [pick(["mood.calm", "mood.sensitive"], c + d), pick(["energy.low", "energy.normal"], c + d), pick(["sleep.restless", "sleep.good"], c + d + 1)], updatedAt: 0 });
    if (c >= 3) {
      // Daily temperatures with a rise the day after ovulation. The newest cycle is still before it.
      const len = c < lens.length ? lens[c] : 11;
      for (let i = 0; i < len; i++) {
        const v = 36.35 + (c < lens.length && i >= lens[c] - 13 ? 0.4 : 0) + Math.sin(i * 1.7 + c) * 0.05;
        const date = addDays(start, i);
        const e = out.find((x) => x.date === date);
        if (e) e.bbt = Math.round(v * 100) / 100; else out.push({ date, tags: [], bbt: Math.round(v * 100) / 100, updatedAt: 0 });
      }
    }
    if (c === 2) out.push({ date: addDays(start, 15), tags: ["tests.ovu_pos"], updatedAt: 0 });
    if (c < lens.length) start = addDays(start, lens[c]);
  }
  return out;
}
