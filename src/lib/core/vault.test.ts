import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { Vault, WrongPassphrase, WrongPasskey } from "./vault";
import { deriveKeyFromPrf, randomBytes } from "./crypto";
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

describe("vault passkey", () => {
  it("unlocks with a passkey key and drops it when the passphrase changes", async () => {
    const db = name();
    const v = await Vault.open(db);
    await v.create("correct horse");
    await v.put("a", 1);
    const prf = randomBytes(32), salt = randomBytes(32), credId = randomBytes(16);
    await v.setPasskey(await deriveKeyFromPrf(prf, salt), credId, salt);
    v.close();
    const v2 = await Vault.open(db);
    expect(v2.state).toBe("locked");
    expect(v2.passkey?.credId).toEqual(credId);
    await expect(v2.unlockWithKey(await deriveKeyFromPrf(randomBytes(32), salt))).rejects.toBeInstanceOf(WrongPasskey);
    expect(v2.state).toBe("locked");
    await v2.unlockWithKey(await deriveKeyFromPrf(prf, salt));
    expect((await v2.getAll()).get("a")).toBe(1);
    await v2.setPassphrase("another phrase");
    expect(v2.passkey).toBeNull();
    await v2.setPasskey(await deriveKeyFromPrf(prf, salt), credId, salt);
    await v2.removePasskey();
    expect(v2.passkey).toBeNull();
  });

  it("needs a passphrase first and wipe removes the passkey", async () => {
    const v = await Vault.open(name());
    await v.create();
    const salt = randomBytes(32);
    await expect(v.setPasskey(await deriveKeyFromPrf(randomBytes(32), salt), randomBytes(16), salt)).rejects.toThrow();
    await v.setPassphrase("correct horse");
    await v.setPasskey(await deriveKeyFromPrf(randomBytes(32), salt), randomBytes(16), salt);
    await v.wipe();
    expect(v.passkey).toBeNull();
    expect(v.state).toBe("new");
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
