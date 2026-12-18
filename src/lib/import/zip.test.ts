import { describe, expect, it } from "vitest";
import { BlobWriter, TextReader, ZipWriter } from "@zip.js/zip.js";
import { parseForeign } from "./index";
import { pickClueEntry, readClueZip, zipNeedsPassword, ZipImportError } from "./zip";
import clue from "./fixtures/clue.json?raw";

async function makeZip(files: Record<string, string>, password?: string, encryptionStrength?: 1 | 2 | 3): Promise<Blob> {
  const w = new ZipWriter(new BlobWriter("application/zip"), { password, encryptionStrength, useWebWorkers: false });
  for (const [name, text] of Object.entries(files)) await w.add(name, new TextReader(text));
  return w.close();
}

async function reason(p: Promise<unknown>): Promise<string> {
  try { await p; } catch (e) { return e instanceof ZipImportError ? e.reason : "other"; }
  return "none";
}

describe("Clue ZIP", () => {
  it("imports a ZipCrypto ZIP with the right password", async () => {
    const zip = await makeZip({ "clue/measurements.json": clue, "clue/readme.txt": "hi" }, "secret-pass", undefined);
    expect(await zipNeedsPassword(zip)).toBe(true);
    const r = await parseForeign("export.zip", await readClueZip(zip, "secret-pass"));
    expect(r?.source).toBe("Clue");
    expect(r!.data.days.length).toBeGreaterThan(0);
  });
  it("imports an AES ZIP", async () => {
    const zip = await makeZip({ "measurements.json": clue }, "pässword", 3);
    const r = await parseForeign("export.zip", await readClueZip(zip, "pässword"));
    expect(r?.source).toBe("Clue");
  });
  it("imports a ZIP without a password", async () => {
    const zip = await makeZip({ "measurements.json": clue });
    expect(await zipNeedsPassword(zip)).toBe(false);
    expect((await parseForeign("e.zip", await readClueZip(zip)))?.source).toBe("Clue");
  });
  it("rejects a wrong or missing password", async () => {
    const zip = await makeZip({ "measurements.json": clue }, "right");
    expect(await reason(readClueZip(zip, "wrong"))).toBe("password");
    expect(await reason(readClueZip(zip))).toBe("password");
    const aes = await makeZip({ "measurements.json": clue }, "right", 3);
    expect(await reason(readClueZip(aes, "wrong"))).toBe("password");
  });
  it("reports a ZIP without a JSON file", async () => {
    const zip = await makeZip({ "notes.txt": "x" });
    expect(await reason(readClueZip(zip))).toBe("no-file");
  });
  it("reports a damaged ZIP", async () => {
    expect(await reason(readClueZip(new Blob(["PK\x03\x04 not really a zip"])))).toBe("damaged");
    const zip = await makeZip({ "measurements.json": clue });
    const bytes = new Uint8Array(await zip.arrayBuffer());
    expect(await reason(readClueZip(new Blob([bytes.slice(0, bytes.length - 30)])))).toBe("damaged");
  });
  it("prefers measurements.json and skips metadata", () => {
    const e = (filename: string) => ({ filename, directory: false });
    expect(pickClueEntry([e("__MACOSX/._measurements.json"), e("a/other.json"), e("a/measurements.json")])?.filename).toBe("a/measurements.json");
    expect(pickClueEntry([e("readme.txt")])).toBeNull();
  });
});
