import { describe, expect, it } from "vitest";
import { explainerFor, explainerStrings, PHASE_EXPLAINERS } from "./explain";
import { de } from "../i18n/de/index";

describe("phase explainers", () => {
  it("cover the five phases", () => {
    expect(Object.keys(PHASE_EXPLAINERS).sort()).toEqual(["fertile", "follicular", "luteal", "ovulation", "period"]);
  });
  it("have a title, two or three sentences and two experiences", () => {
    for (const e of Object.values(PHASE_EXPLAINERS)) {
      expect(e.title.length).toBeGreaterThan(0);
      expect(e.body.length).toBeGreaterThanOrEqual(2);
      expect(e.body.length).toBeLessThanOrEqual(3);
      expect(e.experiences).toHaveLength(2);
    }
  });
  it("keep prose free of dashes, semicolons, colons and parentheses", () => {
    for (const s of explainerStrings()) expect(s, s).not.toMatch(/[—;:()]/);
  });
  it("have a German text for every string", () => {
    for (const s of explainerStrings()) expect(de[s], s).toBeTruthy();
  });
  it("return null for late and unknown", () => {
    expect(explainerFor("late")).toBeNull();
    expect(explainerFor("unknown")).toBeNull();
    expect(explainerFor("luteal")?.title).toBe("Luteal phase");
  });
});
