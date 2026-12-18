import { describe, expect, it } from "vitest";
import { allGroupStrings, clampWeek, weekContent, WEEK_MAX, WEEK_MIN } from "./weeks";
import { de } from "../i18n/de/index";

describe("weekContent", () => {
  it("has text for every week from 4 to 40", () => {
    for (let w = WEEK_MIN; w <= WEEK_MAX; w++) {
      const c = weekContent(w);
      expect(c, String(w)).not.toBeNull();
      expect(c!.development.length).toBeGreaterThan(10);
      expect(c!.experience.length).toBeGreaterThan(10);
      expect(c!.thing.length).toBeGreaterThan(2);
      expect(c!.cm).toBeGreaterThan(0);
    }
  });
  it("returns null outside the range", () => {
    expect(weekContent(3)).toBeNull();
    expect(weekContent(41)).toBeNull();
    expect(weekContent(10.5)).toBeNull();
  });
  it("grows from week to week", () => {
    for (let w = WEEK_MIN + 1; w <= WEEK_MAX; w++) {
      expect(weekContent(w)!.cm).toBeGreaterThanOrEqual(weekContent(w - 1)!.cm);
      expect(weekContent(w)!.g).toBeGreaterThanOrEqual(weekContent(w - 1)!.g);
    }
  });
  it("clamps weeks", () => {
    expect(clampWeek(0)).toBe(4);
    expect(clampWeek(52)).toBe(40);
    expect(clampWeek(12)).toBe(12);
  });
});

describe("German for week texts", () => {
  const ui = ["This week", "Week {n}", "Previous week", "Next week", "Back to this week", "Your baby this week", "Baby size", "About {cm} cm and {g} g, similar to {thing}.", "About {cm} cm and under 1 g, similar to {thing}.", "Development", "What you may feel", "Sizes and weights are approximate. This is general information and does not replace advice from your midwife or doctor."];
  it("exists for every string", () => {
    for (const s of [...allGroupStrings(), ...ui]) expect(de[s], s).toBeTruthy();
  });
  it("uses no forbidden punctuation in prose", () => {
    for (const s of allGroupStrings()) for (const tr of [s, de[s]]) expect(tr, tr).not.toMatch(/[;:()—]/);
  });
});
