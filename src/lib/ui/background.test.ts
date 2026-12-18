import { describe, expect, it } from "vitest";
import { BACKGROUNDS, DEFAULT_BG, parseBg, themeColorFor } from "./background";

describe("parseBg", () => {
  it("accepts every known id", () => {
    for (const b of BACKGROUNDS) expect(parseBg(b.id)).toBe(b.id);
  });
  it("falls back to aurora", () => {
    for (const v of [null, undefined, "", "neon", 3, {}, "ROSE"]) expect(parseBg(v)).toBe(DEFAULT_BG);
  });
  it("gives a hex theme color for each id", () => {
    for (const b of BACKGROUNDS) expect(themeColorFor(b.id)).toMatch(/^#[0-9a-f]{6}$/);
  });
});
