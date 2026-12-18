import { describe, expect, it } from "vitest";
import { lockAxis, rowFromY, stepRow } from "./insightsscrub";

describe("lockAxis", () => {
  it("stays undecided under the threshold", () => {
    expect(lockAxis(5, 6)).toBeNull();
    expect(lockAxis(-9, 0)).toBeNull();
  });
  it("locks to the dominant axis", () => {
    expect(lockAxis(12, 3)).toBe("x");
    expect(lockAxis(-2, -14)).toBe("y");
  });
});

describe("rowFromY", () => {
  it("maps y to rows and clamps", () => {
    expect(rowFromY(10, 10, 44, 5)).toBe(0);
    expect(rowFromY(10 + 44 * 2 + 3, 10, 44, 5)).toBe(2);
    expect(rowFromY(-50, 10, 44, 5)).toBe(0);
    expect(rowFromY(9999, 10, 44, 5)).toBe(4);
  });
  it("returns -1 without rows", () => {
    expect(rowFromY(10, 0, 44, 0)).toBe(-1);
  });
});

describe("stepRow", () => {
  it("steps and clamps", () => {
    expect(stepRow(0, -1, 3)).toBe(0);
    expect(stepRow(2, 1, 3)).toBe(2);
    expect(stepRow(1, 1, 3)).toBe(2);
  });
  it("starts from an end when nothing is selected", () => {
    expect(stepRow(-1, 1, 3)).toBe(0);
    expect(stepRow(-1, -1, 3)).toBe(2);
  });
});
