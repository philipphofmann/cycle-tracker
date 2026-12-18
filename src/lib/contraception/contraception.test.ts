import { describe, expect, it } from "vitest";
import { actions, addYears, checkDate, defaultCheck, defaultReplace, nextAction, parseConfig, reminderDates, replaceDate, type BirthControlConfig } from "./contraception";

const cfg = (o: Partial<BirthControlConfig>): BirthControlConfig => ({ method: "ring", start: "2026-01-01", continuous: false, replaceOn: null, checkOn: null, remind: true, ...o });

describe("parseConfig", () => {
  it("accepts a valid config and fills defaults", () => {
    expect(parseConfig({ method: "patch", start: "2026-01-05" })).toEqual({ method: "patch", start: "2026-01-05", continuous: false, replaceOn: null, checkOn: null, remind: true });
  });
  it("rejects broken data", () => {
    expect(parseConfig(null)).toBeNull();
    expect(parseConfig({ method: "x", start: "2026-01-05" })).toBeNull();
    expect(parseConfig({ method: "ring", start: "nope" })).toBeNull();
  });
  it("drops bad optional dates", () => {
    expect(parseConfig({ method: "implant", start: "2026-01-05", replaceOn: "bad" })?.replaceOn).toBeNull();
  });
});

describe("addYears", () => {
  it("keeps the day", () => { expect(addYears("2026-03-10", 3)).toBe("2029-03-10"); });
  it("moves 29 February to 28 February", () => { expect(addYears("2024-02-29", 1)).toBe("2025-02-28"); expect(addYears("2024-02-29", 4)).toBe("2028-02-29"); });
});

describe("ring", () => {
  const c = cfg({ start: "2026-01-01" });
  it("takes the ring out after 21 days", () => {
    expect(nextAction(c, "2026-01-10")).toEqual({ kind: "ring-out", date: "2026-01-22", inDays: 12 });
    expect(nextAction(c, "2026-01-22")?.inDays).toBe(0);
  });
  it("puts a new ring in after the week out", () => {
    expect(nextAction(c, "2026-01-23")).toEqual({ kind: "ring-in", date: "2026-01-29", inDays: 6 });
  });
  it("repeats the cycle", () => {
    expect(nextAction(c, "2026-02-02")).toEqual({ kind: "ring-out", date: "2026-02-19", inDays: 17 });
  });
  it("changes a continuous ring every four weeks", () => {
    const k = cfg({ continuous: true });
    expect(actions(k, "2026-01-02").map((a) => [a.kind, a.date]).slice(0, 2)).toEqual([["ring-change", "2026-01-29"], ["ring-change", "2026-02-26"]]);
  });
  it("starts with a ring in a start date that lies ahead", () => {
    expect(nextAction(c, "2025-12-30")).toEqual({ kind: "ring-in", date: "2026-01-01", inDays: 2 });
  });
});

describe("patch", () => {
  const c = cfg({ method: "patch", start: "2026-01-02" });
  it("changes weekly for three weeks, then goes patch free", () => {
    expect(actions(c, "2026-01-03", 40).map((a) => [a.kind, a.date])).toEqual([
      ["patch-change", "2026-01-09"], ["patch-change", "2026-01-16"], ["patch-off", "2026-01-23"], ["patch-on", "2026-01-30"],
      ["patch-change", "2026-02-06"],
    ]);
  });
  it("finds the next change far from the start", () => {
    expect(nextAction(c, "2026-06-01")?.date).toBe("2026-06-05");
  });
});

describe("injection", () => {
  const c = cfg({ method: "injection", start: "2026-01-01" });
  it("is due 13 weeks after the last injection", () => {
    expect(nextAction(c, "2026-02-01")).toEqual({ kind: "injection", date: "2026-04-02", inDays: 60 });
  });
  it("keeps an overdue date with a negative count", () => {
    expect(nextAction(c, "2026-04-05")?.inDays).toBe(-3);
  });
});

describe("implant and IUD", () => {
  it("defaults to 3, 5 and 10 years", () => {
    expect(defaultReplace("implant", "2026-02-01")).toBe("2029-02-01");
    expect(defaultReplace("hormonal-iud", "2026-02-01")).toBe("2031-02-01");
    expect(defaultReplace("copper-iud", "2026-02-01")).toBe("2036-02-01");
    expect(defaultReplace("ring", "2026-02-01")).toBeNull();
  });
  it("uses an edited replace date", () => {
    expect(replaceDate(cfg({ method: "implant", start: "2026-02-01", replaceOn: "2028-12-01" }))).toBe("2028-12-01");
  });
  it("defaults the IUD check-up to the next yearly date", () => {
    const c = cfg({ method: "hormonal-iud", start: "2025-03-01" });
    expect(checkDate(c, "2026-01-01")).toBe("2026-03-01");
    expect(checkDate(c, "2026-03-02")).toBe("2027-03-01");
  });
  it("gives no default check-up when the replace date comes first", () => {
    expect(defaultCheck({ method: "hormonal-iud", start: "2025-03-01", replaceOn: "2026-01-01" }, "2025-04-01")).toBeNull();
  });
  it("lists the check-up before the replace date", () => {
    const c = cfg({ method: "copper-iud", start: "2026-01-10", checkOn: "2026-03-01" });
    expect(actions(c, "2026-02-01").map((a) => a.kind)).toEqual(["check", "replace"]);
  });
  it("drops a check-up that has passed and keeps an overdue replace date", () => {
    const c = cfg({ method: "implant", start: "2020-01-01" });
    expect(nextAction(c, "2026-01-01")).toEqual({ kind: "replace", date: "2023-01-01", inDays: -1096 });
    const i = cfg({ method: "hormonal-iud", start: "2026-01-10", checkOn: "2026-03-01" });
    expect(actions(i, "2026-04-01").map((a) => a.kind)).toEqual(["replace"]);
  });
  it("returns no action for an empty edge", () => {
    expect(nextAction(cfg({ method: "implant", start: "2026-01-01" }), "2026-01-02")?.kind).toBe("replace");
  });
});

describe("reminderDates", () => {
  it("is empty when off or unset", () => {
    expect(reminderDates(null, "2026-01-01")).toEqual([]);
    expect(reminderDates(cfg({ remind: false }), "2026-01-01")).toEqual([]);
  });
  it("reminds on the day for ring and patch", () => {
    expect(reminderDates(cfg({}), "2026-01-10", ).slice(0, 2)).toEqual(["2026-01-22", "2026-01-29"]);
  });
  it("reminds three days ahead for an injection", () => {
    expect(reminderDates(cfg({ method: "injection", start: "2026-01-01" }), "2026-03-01")).toEqual(["2026-03-30"]);
  });
  it("reminds two weeks ahead for a replace date", () => {
    expect(reminderDates(cfg({ method: "implant", start: "2026-01-01", replaceOn: "2026-03-01" }), "2026-01-05")).toEqual(["2026-02-15"]);
  });
  it("uses the first day when the reminder date has passed but the action has not", () => {
    expect(reminderDates(cfg({ method: "implant", start: "2026-01-01", replaceOn: "2026-03-01" }), "2026-02-25")).toEqual(["2026-02-25"]);
  });
  it("leaves out overdue actions", () => {
    expect(reminderDates(cfg({ method: "injection", start: "2026-01-01" }), "2026-05-01")).toEqual([]);
  });
});
