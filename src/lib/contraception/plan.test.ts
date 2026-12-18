import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { clearPlan, readPlan, syncPlan } from "../notify/plan";

describe("syncPlan with birth control", () => {
  const src = { predictions: [{ start: "2026-05-10" }], settings: { reminderLeadDays: 3 } };
  it("adds the next change with neutral text", async () => {
    const extras = { contraception: { method: "ring", start: "2026-05-01" } };
    await syncPlan({ ...src, extras }, "2026-05-02");
    const plan = await readPlan();
    expect(plan.map((i) => i.date)).toEqual(["2026-05-07", "2026-05-22", "2026-05-29", "2026-06-19", "2026-06-26"].filter((d) => d <= "2026-07-01"));
    for (const i of plan) expect([i.title, i.body]).toEqual(["Heads-up", "Check your app"]);
    await clearPlan();
  });
  it("keeps one item per date", async () => {
    const extras = { contraception: { method: "ring", start: "2026-04-16" } };
    await syncPlan({ ...src, extras }, "2026-05-02");
    const dates = (await readPlan()).map((i) => i.date);
    expect(new Set(dates).size).toBe(dates.length);
    await clearPlan();
  });
  it("adds nothing when reminders are off or the data is broken", async () => {
    await syncPlan({ ...src, extras: { contraception: { method: "ring", start: "2026-05-01", remind: false } } }, "2026-05-02");
    expect((await readPlan()).map((i) => i.date)).toEqual(["2026-05-07"]);
    await syncPlan({ ...src, extras: { contraception: { method: "nope" } } }, "2026-05-02");
    expect((await readPlan()).map((i) => i.date)).toEqual(["2026-05-07"]);
    await clearPlan();
  });
});
