import { describe, expect, it } from "vitest";
import { de } from "./de/index";

describe("German strings", () => {
  it("keep every placeholder of the English key", () => {
    for (const [en, tr] of Object.entries(de)) {
      const want = (en.match(/\{\w+\}/g) ?? []).sort().join();
      const got = (tr.match(/\{\w+\}/g) ?? []).sort().join();
      expect(got, en).toBe(want);
    }
  });
  it("use no em dash", () => {
    for (const tr of Object.values(de)) expect(tr).not.toContain("—");
  });
});
