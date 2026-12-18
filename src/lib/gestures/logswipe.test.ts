import { describe, expect, it } from "vitest";
import { follow, lockAxis, stepFromSwipe } from "./logswipe";

describe("lockAxis", () => {
  it("waits below the threshold", () => expect(lockAxis(6, 5)).toBeNull());
  it("locks horizontal", () => expect(lockAxis(14, 3)).toBe("x"));
  it("locks vertical", () => expect(lockAxis(3, -14)).toBe("y"));
  it("prefers vertical on a diagonal", () => expect(lockAxis(12, 11)).toBe("y"));
});

describe("follow", () => {
  it("is 1 to 1 inside the width", () => expect(follow(-120, 360)).toBe(-120));
  it("resists past the width", () => expect(follow(460, 360)).toBe(380));
});

describe("stepFromSwipe", () => {
  it("steps next on a far left swipe", () => expect(stepFromSwipe(-150, 360, 0.1)).toBe(1));
  it("steps previous on a far right swipe", () => expect(stepFromSwipe(150, 360, 0.1)).toBe(-1));
  it("snaps back on a short slow drag", () => expect(stepFromSwipe(-60, 360, 0.1)).toBe(0));
  it("steps on a fast flick", () => expect(stepFromSwipe(-60, 360, -0.9)).toBe(1));
  it("ignores a tiny fast twitch", () => expect(stepFromSwipe(-20, 360, -0.9)).toBe(0));
});
