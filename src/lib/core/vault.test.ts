import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { Vault, WrongPassphrase } from "./vault";
import { makeBackup, readBackup, toCSV, backupNeedsPassphrase } from "./backup";
import { DEFAULT_SETTINGS } from "./model";

let n = 0;
const name = () => "test-" + n++;

describe("vault", () => {
  it("stores encrypted records without a passphrase", async () => {
    const db = name();
    const v = await Vault.open(db);
    expect(v.state).toBe("new");
    await v.create();
    await v.put("day:2026-01-01", { flow: "heavy" });
    v.close();
    const v2 = await Vault.open(db);
    expect(v2.state).toBe("unlocked");
    expect((await v2.getAll()).get("day:2026-01-01")).toEqual({ flow: "heavy" });
  });

  it("locks with a passphrase and keeps data when it changes", async () => {
    const db = name();
    const v = await Vault.open(db);
    await v.create("correct horse");
    await v.put("a", 1);
    v.close();
    const v2 = await Vault.open(db);
    expect(v2.state).toBe("locked");
    await expect(v2.unlock("wrong")).rejects.toBeInstanceOf(WrongPassphrase);
    await v2.unlock("correct horse");
    expect((await v2.getAll()).get("a")).toBe(1);
    await v2.setPassphrase(null);
    v2.close();
    const v3 = await Vault.open(db);
    expect(v3.state).toBe("unlocked");
    expect((await v3.getAll()).get("a")).toBe(1);
  });
});

describe("backup", () => {
  const data = { days: [{ date: "2026-01-01", flow: "light" as const, tags: ["pain.cramps"], note: 'a "b", c', updatedAt: 1 }], settings: DEFAULT_SETTINGS, customTags: [] };

  it("round-trips an encrypted backup", async () => {
    const text = await makeBackup(data, "pw");
    expect(text).not.toContain("cramps");
    expect(backupNeedsPassphrase(text)).toBe(true);
    await expect(readBackup(text, "nope")).rejects.toThrow(/Wrong passphrase/);
    expect(await readBackup(text, "pw")).toEqual(data);
  });

  it("round-trips a plain backup and writes CSV", async () => {
    expect(await readBackup(await makeBackup(data))).toEqual(data);
    expect(toCSV(data)).toBe('date,flow,bbt,tags,note\n2026-01-01,light,,Cramps,"a ""b"", c"\n');
  });
});
