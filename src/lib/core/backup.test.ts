import { describe, expect, it } from "vitest";
import { makeBackup, readBackup } from "./backup";
import { DEFAULT_SETTINGS } from "./model";
import { CATEGORIES, hiddenCategoryIds, isScaled } from "./tags";

const data = {
  days: [{ date: "2026-02-01", tags: ["pain.cramps", "body.bloating", "mood.happy"], intensity: { "pain.cramps": 3 as const, "body.bloating": 1 as const }, updatedAt: 1 }],
  settings: DEFAULT_SETTINGS,
  customTags: [],
  extras: { hiddenCategories: ["skin"] },
};

describe("intensity in backups", () => {
  it("keeps intensity in a plain backup", async () => {
    expect(await readBackup(await makeBackup(data))).toEqual(data);
  });

  it("keeps intensity in an encrypted backup", async () => {
    expect(await readBackup(await makeBackup(data, "pw"), "pw")).toEqual(data);
  });

  it("imports an older backup without intensity", async () => {
    const old = { days: [{ date: "2026-01-01", tags: ["pain.cramps"], updatedAt: 1 }], settings: DEFAULT_SETTINGS, customTags: [] };
    const back = await readBackup(await makeBackup(old));
    expect(back.days[0]).toEqual(old.days[0]);
    expect("intensity" in back.days[0]).toBe(false);
  });

  it("drops intensity values that are invalid or have no tag", async () => {
    const bad = { ...data, days: [{ ...data.days[0], intensity: { "pain.cramps": 2, "body.bloating": 7, "mood.happy": 2, "sleep.good": 1 } as never }] };
    const back = await readBackup(await makeBackup(bad));
    expect(back.days[0].intensity).toEqual({ "pain.cramps": 2, "mood.happy": 2 });
  });
});

describe("tags", () => {
  it("scales pain and the marked body tags", () => {
    expect(isScaled("pain.cramps")).toBe(true);
    expect(isScaled("body.nausea")).toBe(true);
    expect(isScaled("body.cravings")).toBe(false);
    expect(isScaled("custom.x", [{ id: "custom.x", category: "pain" }])).toBe(true);
  });

  it("keeps body.acne as a stored id and hides optional categories by default", () => {
    const ids = CATEGORIES.flatMap((c) => c.tags.map((t) => t.id));
    expect(ids).toContain("body.acne");
    expect(new Set(ids).size).toBe(ids.length);
    expect(hiddenCategoryIds(undefined).sort()).toEqual(["ailment", "mind", "products", "skin", "sleephours", "supplements", "urine", "vulva"]);
    expect(hiddenCategoryIds([])).toEqual([]);
  });
});
