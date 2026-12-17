import { describe, expect, it } from "vitest";
import { isISODate } from "../core/dates";
import { CATEGORIES } from "../core/tags";
import { ImportTooLargeError, parseForeign } from "./index";
import drip from "./fixtures/drip.csv?raw";
import clue from "./fixtures/clue.json?raw";
import clueLegacy from "./fixtures/clue-legacy.json?raw";
import flo from "./fixtures/flo.json?raw";
import mensinator from "./fixtures/mensinator.json?raw";
import generic from "./fixtures/generic.csv?raw";
import genericSemi from "./fixtures/generic-semicolon.csv?raw";

const builtIn = new Set(CATEGORIES.flatMap((c) => c.tags.map((t) => t.id)));
const day = (r: Awaited<ReturnType<typeof parseForeign>>, d: string) => r!.data.days.find((x) => x.date === d);

function expectConsistent(r: NonNullable<Awaited<ReturnType<typeof parseForeign>>>) {
  const custom = new Set(r.data.customTags.map((t) => t.id));
  for (const t of r.data.customTags) {
    expect(t.id.startsWith("custom.")).toBe(true);
    expect(t.category).toBe("imported");
  }
  for (const d of r.data.days) {
    expect(isISODate(d.date)).toBe(true);
    for (const id of d.tags) expect(builtIn.has(id) || custom.has(id)).toBe(true);
  }
}

describe("drip", () => {
  it("reads flow, bbt, note and tags", async () => {
    const r = (await parseForeign("drip.csv", drip))!;
    expect(r.source).toBe("drip");
    expectConsistent(r);
    expect(day(r, "2026-03-01")!.flow).toBe("spotting");
    expect(day(r, "2026-03-02")).toMatchObject({ flow: "light" });
    expect(day(r, "2026-03-02")!.tags).toEqual(expect.arrayContaining(["pain.cramps", "sex.protected", "custom.stressed"]));
    expect(day(r, "2026-03-03")).toMatchObject({ flow: "heavy", bbt: 36.65, note: 'slept badly\nwoke at "5"' });
    expect(day(r, "2026-03-03")!.tags).toContain("mood.happy");
    expect(day(r, "2026-03-04")!.tags).toEqual(expect.arrayContaining(["sex.high_drive", "discharge.egg_white"]));
    expect(day(r, "2026-03-05")!.note).toBe("only a note");
    expect(r.data.customTags.map((t) => t.label)).toEqual(expect.arrayContaining(["Stressed", "Migraine"]));
  });
  it("counts rows with bad dates", async () => {
    const r = (await parseForeign("x.csv", drip))!;
    expect(r.skippedRows).toBe(2);
    expect(r.skipped[0]).toMatch(/^2 rows/);
    expect(r.skipped.join()).toMatch(/cervix/);
    expect(r.data.days.some((d) => d.date === "2026-02-30")).toBe(false);
  });
});

describe("Clue", () => {
  it("reads measurements.json", async () => {
    const r = (await parseForeign("measurements.json", clue))!;
    expect(r.source).toBe("Clue");
    expectConsistent(r);
    expect(day(r, "2026-03-01")!.flow).toBe("light");
    expect(day(r, "2026-03-02")!.flow).toBe("heavy");
    expect(day(r, "2026-03-03")!.flow).toBe("heavy");
    expect(day(r, "2026-03-04")).toBeUndefined();
    expect(day(r, "2026-03-05")!.flow).toBe("spotting");
    expect(day(r, "2026-03-02")!.tags).toEqual(expect.arrayContaining(["pain.cramps", "mood.happy", "custom.jaw_tension"]));
    expect(day(r, "2026-03-14")!.tags).toEqual(["tests.ovu_pos"]);
    expect(r.skippedRows).toBe(3);
  });
  it("reads the legacy backup", async () => {
    const r = (await parseForeign("backup.cluedata", clueLegacy))!;
    expect(r.source).toBe("Clue");
    expect(day(r, "2026-03-01")!.flow).toBe("medium");
    expect(r.skippedRows).toBe(1);
    expect(r.skipped.join()).toMatch(/pain records/);
  });
});

describe("Flo", () => {
  it("expands cycles into days", async () => {
    const r = (await parseForeign("flo.json", flo))!;
    expect(r.source).toBe("Flo");
    expect(r.data.days.filter((d) => d.date < "2026-04-01" && d.date >= "2026-03-01").map((d) => [d.date, d.flow])).toEqual([
      ["2026-03-01", "heavy"], ["2026-03-02", "medium"], ["2026-03-03", "light"], ["2026-03-04", "medium"],
      ["2026-03-29", "medium"], ["2026-03-30", "medium"],
    ]);
  });
  it("caps long periods and skips bad cycles", async () => {
    const r = (await parseForeign("flo.json", flo))!;
    expect(r.data.days.filter((d) => d.date.startsWith("2025"))).toHaveLength(15);
    expect(r.skippedRows).toBe(1);
    expect(r.skipped.join()).toMatch(/point_events_manual_v2/);
  });
});

describe("Mensinator", () => {
  it("maps flow symptoms, period days and other symptoms", async () => {
    const r = (await parseForeign("mensinator_20260301_1234.json", mensinator))!;
    expect(r.source).toBe("Mensinator");
    expectConsistent(r);
    expect(day(r, "2026-03-01")!.flow).toBe("medium");
    expect(day(r, "2026-03-02")!.flow).toBe("heavy");
    expect(day(r, "2026-03-02")!.tags).toContain("pain.cramps");
    expect(day(r, "2026-03-03")!.flow).toBe("medium");
    expect(day(r, "2026-03-14")!.tags).toEqual(["custom.sore_knees"]);
    expect(day(r, "2026-03-15")!.tags).toEqual(["custom.ovulation_day"]);
    expect(r.skippedRows).toBe(2);
    expect(r.skipped.join()).toMatch(/app settings/);
  });
});

describe("generic CSV", () => {
  it("reads words, numbers, dotted dates and tags", async () => {
    const r = (await parseForeign("my.csv", generic))!;
    expect(r.source).toBe("CSV");
    expectConsistent(r);
    expect(day(r, "2026-03-01")).toMatchObject({ flow: "light", note: "first day" });
    expect(day(r, "2026-03-01")!.tags).toEqual(["pain.cramps", "custom.sore_knees"]);
    expect(day(r, "2026-03-02")!.flow).toBe("heavy");
    expect(day(r, "2026-03-03")!.flow).toBe("medium");
    expect(day(r, "2026-03-04")!.flow).toBeUndefined();
    expect(r.skippedRows).toBe(2);
    expect(r.skipped.join()).toMatch(/unreadable flow values/);
  });
  it("reads semicolons and German words", async () => {
    const r = (await parseForeign("x.csv", genericSemi))!;
    expect(r.data.days.map((d) => d.flow)).toEqual(["heavy", "light"]);
  });
});

describe("safety", () => {
  it("returns null for unknown files", async () => {
    expect(await parseForeign("a.txt", "hello")).toBeNull();
    expect(await parseForeign("a.json", "{not json")).toBeNull();
    expect(await parseForeign("a.json", '{"a":1}')).toBeNull();
    expect(await parseForeign("a.csv", "a,b\n1,2\n")).toBeNull();
    expect(await parseForeign("a.csv", 'date,flow\n"2026-01-01,light')).toBeNull();
  });
  it("rejects files over 20 MB", async () => {
    await expect(parseForeign("big.csv", "x".repeat(20 * 1024 * 1024 + 1))).rejects.toBeInstanceOf(ImportTooLargeError);
  });
  it("does not pollute prototypes or evaluate content", async () => {
    const evil = '[{"type":"__proto__","date":"2026-03-01","value":[{"option":"constructor"}]},{"type":"period","date":"2026-03-02","value":{"option":"=cmd|calc"}}]';
    const r = (await parseForeign("e.json", evil))!;
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(day(r, "2026-03-02")!.flow).toBe("medium");
  });
});
