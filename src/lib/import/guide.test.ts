import { describe, expect, it } from "vitest";
import { looksLikeZip } from "./guide";

describe("looksLikeZip", () => {
  it("detects by name", () => expect(looksLikeZip("clue-export.ZIP", "{}")).toBe(true));
  it("detects by header", () => expect(looksLikeZip("export", "PKabc")).toBe(true));
  it("accepts JSON and CSV", () => {
    expect(looksLikeZip("measurements.json", "[]")).toBe(false);
    expect(looksLikeZip("drip.csv", "date,flow")).toBe(false);
  });
});
