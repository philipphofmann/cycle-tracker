// Opens an export ZIP in the browser, including password protected ones (ZipCrypto and AES).
// The library runs without web workers. It loads nothing from the network.
import type { Entry } from "@zip.js/zip.js";
import { MAX_FILE_CHARS } from "./shared";
import { t } from "../i18n/index.svelte";

/** Loads the library on first use so it stays out of the main bundle. */
let lib: Promise<typeof import("@zip.js/zip.js")> | undefined;
function zipLib() {
  lib ??= import("@zip.js/zip.js").then((m) => { m.configure({ useWebWorkers: false }); return m; });
  return lib;
}

export type ZipFailure = "password" | "no-file" | "damaged" | "too-large";

export class ZipImportError extends Error {
  constructor(public reason: ZipFailure) { super(reason); }
}

/** User text for a failed ZIP read. */
export function zipErrorText(e: unknown): string {
  if (e instanceof ZipImportError) {
    if (e.reason === "password") return t("The password does not fit this ZIP file. Check it and try again.");
    if (e.reason === "no-file") return t("The ZIP file has no JSON file inside. Check that it is the export from your old app.");
    if (e.reason === "too-large") return t("The file is larger than 20 MB.");
    return t("The ZIP file is damaged or incomplete. Download it again and choose the new file.");
  }
  return t("The import failed. Your data is unchanged. Try again or choose another file.");
}

/** A JSON entry is a candidate. measurements.json wins. Folders and macOS metadata do not count. */
export function pickClueEntry<T extends { filename: string; directory: boolean }>(entries: T[]): T | null {
  const json = entries.filter((e) => !e.directory && !/(^|\/)(__MACOSX\/|\._)/.test(e.filename) && /\.json$/i.test(e.filename));
  const base = (e: T) => e.filename.split("/").pop()!.toLowerCase();
  return json.find((e) => base(e) === "measurements.json") ?? json.find((e) => /measurement/.test(base(e))) ?? json[0] ?? null;
}

/** True when the first bytes are a ZIP signature. */
export async function isZipFile(file: File): Promise<boolean> {
  if (/\.zip$/i.test(file.name)) return true;
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  return head[0] === 0x50 && head[1] === 0x4b && (head[2] === 3 || head[2] === 5) && (head[3] === 4 || head[3] === 6);
}

/** Reads the text of the Clue JSON file inside the ZIP. Throws ZipImportError. */
export async function readClueZip(file: Blob, password?: string): Promise<string> {
  const { BlobReader, TextWriter, ZipReader } = await zipLib();
  const reader = new ZipReader(new BlobReader(file), { password: password || undefined });
  try {
    let entries: Entry[];
    try { entries = await reader.getEntries(); } catch { throw new ZipImportError("damaged"); }
    const entry = pickClueEntry(entries);
    if (!entry || entry.directory) throw new ZipImportError("no-file");
    if (entry.uncompressedSize > MAX_FILE_CHARS) throw new ZipImportError("too-large");
    if (entry.encrypted && !password) throw new ZipImportError("password");
    try {
      return await entry.getData(new TextWriter(), { password: password || undefined });
    } catch (e) {
      // A wrong ZipCrypto password can pass the check byte and then fail in the decoder or the CRC.
      if (entry.encrypted) throw new ZipImportError("password");
      throw new ZipImportError("damaged");
    }
  } finally {
    await reader.close().catch(() => {});
  }
}

/** True when the ZIP has an encrypted JSON entry. Used to decide whether to ask for a password. */
export async function zipNeedsPassword(file: Blob): Promise<boolean> {
  const { BlobReader, ZipReader } = await zipLib();
  const reader = new ZipReader(new BlobReader(file));
  try {
    const entry = pickClueEntry(await reader.getEntries());
    return !!entry?.encrypted;
  } catch { throw new ZipImportError("damaged"); } finally { await reader.close().catch(() => {}); }
}
