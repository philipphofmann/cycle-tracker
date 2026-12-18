import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { clearPlan, dueItems, readPlan, syncPlan } from "./plan";
import { markShown, readShown, itemKey } from "./db";
import { MAX_REMINDERS, customPlanItems, newId, parseReminders, remove, upsert, type CustomReminder } from "./custom";
import { buildCustomICS, buildICS } from "../share/ics";

const water: CustomReminder = { id: "abc123", title: "Drink water", time: "10:30", days: [0, 1, 2, 3, 4, 5, 6], on: true };
const iron: CustomReminder = { id: "iron01", title: "Take iron", time: "08:00", days: [0, 2], on: true };

describe("parseReminders", () => {
  it("keeps valid entries and drops broken ones", () => {
    const list = parseReminders([water, { ...iron, time: "25:00" }, { ...iron, title: "  " }, null, "x", { ...water }, { ...iron, days: [] }]);
    expect(list.map((r) => r.id)).toEqual(["abc123", "iron01"]);
    expect(list[1].days).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });
  it("returns nothing for bad data and limits the count", () => {
    expect(parseReminders(undefined)).toEqual([]);
    expect(parseReminders({})).toEqual([]);
    const many = Array.from({ length: 30 }, (_, i) => ({ ...water, id: "id" + i }));
    expect(parseReminders(many)).toHaveLength(MAX_REMINDERS);
  });
  it("trims and shortens the title", () => {
    expect(parseReminders([{ ...water, title: "  a   b " + "x".repeat(80) }])[0].title.length).toBeLessThanOrEqual(40);
  });
});

describe("list helpers", () => {
  it("adds, replaces and removes", () => {
    let l = upsert([], water);
    l = upsert(l, iron);
    l = upsert(l, { ...water, title: "Water" });
    expect(l.map((r) => r.title)).toEqual(["Water", "Take iron"]);
    expect(remove(l, "abc123").map((r) => r.id)).toEqual(["iron01"]);
  });
  it("refuses a new reminder when full", () => {
    const full = Array.from({ length: MAX_REMINDERS }, (_, i) => ({ ...water, id: "i" + i }));
    expect(upsert(full, iron)).toBe(full);
  });
  it("makes an unused id", () => {
    const seq = [0, 0, 0.5];
    const id = newId([{ ...water, id: "000000" }], () => seq.shift()!);
    expect(id).not.toBe("000000");
  });
});

describe("customPlanItems", () => {
  it("gives daily reminders for the horizon", () => {
    const p = customPlanItems([water], "2026-12-18");
    expect(p).toHaveLength(14);
    expect(p[0]).toEqual({ date: "2026-12-18", title: "Drink water", body: "", id: "abc123", time: "10:30" });
  });
  it("follows the chosen weekdays and skips paused reminders", () => {
    // 2026-12-21 is a Monday, 2026-12-23 a Wednesday.
    const p = customPlanItems([iron, { ...water, on: false }], "2026-12-18", 7);
    expect(p.map((i) => i.date)).toEqual(["2026-12-21", "2026-12-23"]);
  });
});

describe("dueItems with times", () => {
  const items = [
    { date: "2026-12-18", title: "a", body: "", id: "x", time: "10:30" },
    { date: "2026-12-17", title: "old", body: "", id: "x", time: "10:30" },
    { date: "2026-12-19", title: "later", body: "", id: "x", time: "08:00" },
    { date: "2026-12-18", title: "p", body: "b" },
  ];
  it("waits for the time and never shows yesterday", () => {
    expect(dueItems(items, new Set(), "2026-12-18", "10:29").map((i) => i.title)).toEqual(["p"]);
    expect(dueItems(items, new Set(), "2026-12-18", "10:30").map((i) => i.title)).toEqual(["a", "p"]);
  });
  it("skips shown items by key", () => {
    expect(dueItems(items, new Set([itemKey(items[0])]), "2026-12-18", "12:00").map((i) => i.title)).toEqual(["p"]);
  });
});

describe("syncPlan with custom reminders", () => {
  it("stores several items per date with the user's title", async () => {
    const src = { predictions: [{ start: "2026-12-20" }], settings: { reminderLeadDays: 2 }, extras: { customReminders: [water, iron] } };
    await markShown("2026-12-18#abc123");
    const plan = await syncPlan(src, "2026-12-18");
    expect(plan.filter((i) => i.date === "2026-12-18").map((i) => i.title)).toEqual(["Heads-up", "Drink water"]);
    const stored = await readPlan();
    expect(stored).toHaveLength(plan.length);
    expect(stored.some((i) => i.title === "Take iron" && i.date === "2026-12-21" && i.time === "08:00")).toBe(true);
    expect((await readShown()).has("2026-12-18#abc123")).toBe(true);
    await clearPlan();
  });
});

describe("calendar export", () => {
  const now = new Date("2026-12-18T10:00:00Z");
  it("writes repeating events with the title and an alarm", () => {
    const ics = buildCustomICS([water, iron, { ...water, id: "off001", on: false }], "2026-12-18", now);
    expect(ics).toContain("UID:custom-abc123@cycle.local");
    expect(ics).toContain("DTSTART:20261218T103000");
    expect(ics).toContain("RRULE:FREQ=DAILY");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=MO,WE");
    expect(ics).toContain("DTSTART:20261221T080000");
    expect(ics).toContain("SUMMARY:Take iron");
    expect(ics).toContain("TRIGGER:PT0M");
    expect(ics).not.toContain("off001");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });
  it("adds custom events to the period export when asked", () => {
    expect(buildICS([], undefined, now)).not.toContain("custom-");
    expect(buildICS([], undefined, now, { list: [water], from: "2026-12-18" })).toContain("custom-abc123");
  });
});
