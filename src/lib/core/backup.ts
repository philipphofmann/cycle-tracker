// Backup files. An encrypted backup has its own passphrase and salt, so it opens on any device.

import { deriveKey, fromB64, openJSON, randomBytes, sealJSON, toB64, PBKDF2_ITERATIONS } from "./crypto";
import { isISODate } from "./dates";
import type { CustomTag, DayEntry, Settings } from "./model";
import { tagLabel } from "./tags";

export const APP_ID = "cycle-app";
export const BACKUP_FORMAT = 1;

export interface AppData {
  days: DayEntry[];
  settings: Settings;
  customTags: CustomTag[];
  /** Feature data such as the pill pack or pregnancy. Optional for old backups. */
  extras?: Record<string, unknown>;
}

interface PlainFile { app: string; format: number; encrypted: false; exportedAt: string; data: AppData }
interface EncFile {
  app: string; format: number; encrypted: true; exportedAt: string;
  kdf: { name: "PBKDF2"; hash: "SHA-256"; iterations: number; salt: string };
  iv: string; ct: string;
}

export async function makeBackup(data: AppData, passphrase?: string, now = new Date()): Promise<string> {
  const exportedAt = now.toISOString();
  if (!passphrase) return JSON.stringify({ app: APP_ID, format: BACKUP_FORMAT, encrypted: false, exportedAt, data } satisfies PlainFile, null, 1);
  const salt = randomBytes(16);
  const key = await deriveKey(passphrase, salt, PBKDF2_ITERATIONS);
  const { iv, ct } = await sealJSON(key, data);
  const file: EncFile = {
    app: APP_ID, format: BACKUP_FORMAT, encrypted: true, exportedAt,
    kdf: { name: "PBKDF2", hash: "SHA-256", iterations: PBKDF2_ITERATIONS, salt: toB64(salt) },
    iv: toB64(iv), ct: toB64(ct),
  };
  return JSON.stringify(file);
}

export class BackupError extends Error {}

export function backupNeedsPassphrase(text: string): boolean {
  try { return JSON.parse(text)?.encrypted === true; } catch { return false; }
}

export async function readBackup(text: string, passphrase?: string): Promise<AppData> {
  let f: PlainFile | EncFile;
  try { f = JSON.parse(text); } catch { throw new BackupError("The file is not a backup from this app."); }
  if (f?.app !== APP_ID) throw new BackupError("The file is not a backup from this app.");
  if (f.format > BACKUP_FORMAT) throw new BackupError("The backup comes from a newer version of the app.");
  let data: AppData;
  if (f.encrypted) {
    if (!passphrase) throw new BackupError("This backup needs its passphrase.");
    const key = await deriveKey(passphrase, fromB64(f.kdf.salt), f.kdf.iterations);
    try { data = await openJSON<AppData>(key, { iv: fromB64(f.iv), ct: fromB64(f.ct) }); }
    catch { throw new BackupError("Wrong passphrase for this backup."); }
  } else {
    data = f.data;
  }
  return validate(data);
}

function validate(d: AppData): AppData {
  if (!d || !Array.isArray(d.days)) throw new BackupError("The backup has no day entries.");
  const days = d.days.filter((x) => isISODate(x?.date)).map((x) => ({ ...x, tags: Array.isArray(x.tags) ? x.tags : [] }));
  const extras = d.extras && typeof d.extras === "object" ? d.extras : undefined;
  return { days, settings: d.settings, customTags: Array.isArray(d.customTags) ? d.customTags : [], ...(extras ? { extras } : {}) };
}

/** Spreadsheet export, one row per logged day. */
export function toCSV(data: AppData): string {
  const esc = (s: string) => (/[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s);
  const rows = [["date", "flow", "bbt", "tags", "note"].join(",")];
  for (const d of [...data.days].sort((a, b) => a.date.localeCompare(b.date))) {
    rows.push([d.date, d.flow ?? "", d.bbt ?? "", esc(d.tags.map((t) => tagLabel(t, data.customTags)).join("; ")), esc(d.note ?? "")].join(","));
  }
  return rows.join("\n") + "\n";
}
