import { describe, expect, it } from "vitest";
import { clampDay, dateToDay, dayAngle, dayToDate, inBand, pointerToDay, scrubDay, stepDay } from "./scrub";

describe("pointerToDay", () => {
  it("maps just right of twelve o'clock to day 1", () => {
    expect(pointerToDay(1, -100, 28)).toBe(1);
  });
  it("maps just left of twelve o'clock to the last day", () => {
    expect(pointerToDay(-1, -100, 28)).toBe(28);
  });
  it("maps three, six and nine o'clock", () => {
    expect(pointerToDay(100, 0, 28)).toBe(8);
    expect(pointerToDay(0, 100, 28)).toBe(15);
    expect(pointerToDay(-100, 0, 28)).toBe(22);
  });
  it("returns the day whose middle angle the pointer sits on", () => {
    for (const len of [21, 28, 35]) {
      for (let d = 1; d <= len; d++) {
        const a = (dayAngle(d, len) * Math.PI) / 180;
        expect(pointerToDay(Math.cos(a) * 90, Math.sin(a) * 90, len)).toBe(d);
      }
    }
  });
});

describe("clamping", () => {
  it("clamps to 1..len", () => {
    expect(clampDay(0, 28)).toBe(1);
    expect(clampDay(-4, 28)).toBe(1);
    expect(clampDay(29, 28)).toBe(28);
    expect(clampDay(12.4, 28)).toBe(12);
  });
  it("steps within bounds", () => {
    expect(stepDay(28, 1, 28)).toBe(28);
    expect(stepDay(1, -1, 28)).toBe(1);
    expect(stepDay(10, 7, 28)).toBe(17);
  });
});

describe("scrubDay", () => {
  it("follows small moves", () => {
    expect(scrubDay(10, 11, 28)).toBe(11);
    expect(scrubDay(10, 9, 28)).toBe(9);
  });
  it("does not wrap from the last day to day 1", () => {
    expect(scrubDay(28, 1, 28)).toBe(28);
    expect(scrubDay(28, 3, 28)).toBe(28);
  });
  it("does not wrap from day 1 to the last day", () => {
    expect(scrubDay(1, 28, 28)).toBe(1);
    expect(scrubDay(1, 26, 28)).toBe(1);
  });
  it("leaves the end when the pointer comes back", () => {
    expect(scrubDay(28, 27, 28)).toBe(27);
  });
  it("stays at the end through a whole drag across twelve o'clock", () => {
    let day = 25;
    for (const raw of [26, 27, 28, 1, 2, 3, 2, 1, 28, 27]) day = scrubDay(day, raw, 28);
    expect(day).toBe(27);
    day = 25;
    for (const raw of [26, 27, 28, 1, 2, 3]) day = scrubDay(day, raw, 28);
    expect(day).toBe(28);
  });
});

describe("band and dates", () => {
  it("accepts only pointers near the radius", () => {
    expect(inBand(100, 0, 100, 24)).toBe(true);
    expect(inBand(111, 0, 100, 24)).toBe(true);
    expect(inBand(113, 0, 100, 24)).toBe(false);
    expect(inBand(0, 0, 100, 24)).toBe(false);
  });
  it("converts between cycle days and dates", () => {
    expect(dayToDate("2026-12-01", 1)).toBe("2026-12-01");
    expect(dayToDate("2026-12-30", 4)).toBe("2027-01-02");
    expect(dateToDay("2026-12-30", "2027-01-02")).toBe(4);
  });
});
