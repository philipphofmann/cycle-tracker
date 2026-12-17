import { describe, expect, it } from "vitest";
import { alarmTrigger, buildICS, escapeText, foldLine, normalizeOptions } from "./ics";
import type { PredictedCycle } from "../core/cycles";

const pred = (start: string, fs: string, fe: string): PredictedCycle => ({
  start, periodEnd: start, ovulation: fs, fertileStart: fs, fertileEnd: fe, earliest: start, latest: start,
});
const preds = [pred("2027-01-10", "2026-12-24", "2026-12-31"), pred("2027-02-07", "2027-01-22", "2027-01-29")];
const now = new Date(Date.UTC(2026, 11, 17, 8, 0, 0));

describe("buildICS", () => {
  it("uses CRLF and ends with CRLF", () => {
    const t = buildICS(preds, {}, now);
    expect(t.endsWith("\r\n")).toBe(true);
    expect(t.replace(/\r\n/g, "")).not.toMatch(/[\r\n]/);
    expect(t.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0")).toBe(true);
  });
  it("makes all-day events with exclusive end and neutral title", () => {
    const t = buildICS(preds, { count: 1 }, now);
    expect(t).toContain("DTSTART;VALUE=DATE:20270110");
    expect(t).toContain("DTEND;VALUE=DATE:20270111");
    expect(t).toContain("SUMMARY:Reminder");
    expect(t).not.toMatch(/SUMMARY:.*period/i);
    expect((t.match(/BEGIN:VEVENT/g) ?? []).length).toBe(1);
  });
  it("uses stable UIDs", () => {
    const a = buildICS(preds, { count: 2 }, now);
    const b = buildICS(preds, { count: 2 }, new Date(Date.UTC(2027, 0, 1)));
    const uids = (x: string) => x.match(/^UID:.*$/gm);
    expect(uids(a)).toEqual(uids(b));
    expect(new Set(uids(a)).size).toBe(2);
  });
  it("adds fertile windows only when asked", () => {
    expect(buildICS(preds, { count: 2 }, now)).not.toContain("fertile-");
    const t = buildICS(preds, { count: 2, fertile: true }, now);
    expect((t.match(/BEGIN:VEVENT/g) ?? []).length).toBe(4);
    expect(t).toContain("DTSTART;VALUE=DATE:20261224");
    expect(t).toContain("DTEND;VALUE=DATE:20270101");
  });
  it("escapes a custom title", () => {
    expect(buildICS(preds, { title: "Mia, plan; ok" }, now)).toContain("SUMMARY:Mia\\, plan\\; ok");
    expect(escapeText("a\nb\\c")).toBe("a\\nb\\\\c");
  });
  it("limits count to available predictions", () => {
    expect((buildICS(preds, { count: 9 }, now).match(/BEGIN:VEVENT/g) ?? []).length).toBe(2);
  });
});

describe("alarmTrigger", () => {
  it("counts back from the start of the day", () => {
    expect(alarmTrigger(2, "09:00")).toBe("-P1DT15H");
    expect(alarmTrigger(1, "20:30")).toBe("-PT3H30M");
    expect(alarmTrigger(0, "09:00")).toBe("PT9H");
    expect(alarmTrigger(0, "00:00")).toBe("PT0M");
    expect(alarmTrigger(3, "00:00")).toBe("-P3D");
  });
});

describe("foldLine", () => {
  it("folds at 75 octets and unfolds to the original", () => {
    const line = "SUMMARY:" + "x".repeat(200);
    const out = foldLine(line);
    const parts = out.split("\r\n");
    expect(parts[0].length).toBe(75);
    expect(parts.slice(1).every((p) => p.startsWith(" ") && p.length <= 75)).toBe(true);
    expect(out.replace(/\r\n /g, "")).toBe(line);
  });
  it("does not split multi-byte characters", () => {
    const line = "SUMMARY:" + "ä".repeat(100) + "😀".repeat(30);
    const out = foldLine(line);
    expect(out.replace(/\r\n /g, "")).toBe(line);
    for (const p of out.split("\r\n")) {
      let n = 0;
      for (const ch of p) { const c = ch.codePointAt(0)!; n += c < 0x80 ? 1 : c < 0x800 ? 2 : c < 0x10000 ? 3 : 4; }
      expect(n).toBeLessThanOrEqual(75);
    }
  });
});

describe("normalizeOptions", () => {
  it("fixes bad input", () => {
    expect(normalizeOptions({ count: 99, leadDays: -3, alarmTime: "25:00", title: "  hi  " })).toEqual({ count: 12, leadDays: 0, alarmTime: "09:00", title: "hi", fertile: false });
    expect(normalizeOptions(null).count).toBe(3);
  });
});
