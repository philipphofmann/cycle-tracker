// Shared helpers for the importers. Every importer treats the file as untrusted data.
// csvRows is ported from the Tide PWA, src/data/otherApps.ts.
// Source: https://github.com/simonvanlierde/tide  License: MIT, Copyright (c) 2026 Simon van Lierde.

import type { CustomTag, DayEntry, Flow } from "../core/model";
import { CATEGORIES } from "../core/tags";
import { t } from "../i18n/index.svelte";
import { isISODate, type ISODate } from "../core/dates";

export const MAX_FILE_CHARS = 20 * 1024 * 1024;
/** Upper bound for stored days. A real export has far fewer. */
export const MAX_DAYS = 100_000;
const MAX_NOTE = 2000;
const MAX_LABEL = 60;

export type Json = Record<string, unknown>;
export const isObject = (v: unknown): v is Json => !!v && typeof v === "object" && !Array.isArray(v);

const FLOW_RANK: Record<Flow, number> = { spotting: 0, light: 1, medium: 2, heavy: 3 };

/** Rows end at a newline outside quotes. Returns null when a quote stays open at the end. */
export function csvRows(text: string, delimiter = ","): string[][] | null {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  const end = (f: string) => (f.endsWith("\r") ? f.slice(0, -1) : f);
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') field += c;
      else if (text[i + 1] === '"') field += text[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === delimiter) {
      row.push(field);
      field = "";
    } else if (c === "\n") {
      rows.push([...row, end(field)]);
      row = [];
      field = "";
    } else field += c;
  }
  if (quoted) return null;
  if (field || row.length > 0) rows.push([...row, end(field)]);
  return rows;
}

/** Accepts YYYY-MM-DD with an optional time part, YYYY/MM/DD and DD.MM.YYYY. Returns null when invalid. */
export function readDate(v: unknown): ISODate | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  let d: string | null = null;
  let m: RegExpMatchArray | null;
  if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|[T ])/))) d = `${m[1]}-${m[2]}-${m[3]}`;
  else if ((m = s.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/))) d = `${m[1]}-${m[2].padStart(2, "0")}-${m[3].padStart(2, "0")}`;
  else if ((m = s.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/))) d = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  return d && isISODate(d) ? d : null;
}

const builtIn = new Map<string, string>();
for (const c of CATEGORIES) for (const t of c.tags) {
  builtIn.set(t.label.toLowerCase(), t.id);
  builtIn.set(t.id.toLowerCase(), t.id);
}

/** Built-in tag id whose label or id equals the text, or undefined. */
export function matchTag(text: string): string | undefined {
  return builtIn.get(text.trim().toLowerCase().replace(/[_-]+/g, " ")) ?? builtIn.get(text.trim().toLowerCase());
}

export function humanize(s: string): string {
  const t = s.replace(/[_.-]+/g, " ").replace(/\s+/g, " ").trim();
  return t ? t[0].toUpperCase() + t.slice(1) : t;
}

/** Sentence for one kind of data that was not imported. Kinds ending in " records" name a record type from the file. */
function skipNote(kind: string, n: number): string {
  if (kind.endsWith(" records")) return t("{n} {kind} records not imported", { n, kind: kind.slice(0, -8) });
  if (kind === "days beyond a 15 day period") return t("{n} days beyond a 15 day period not imported", { n });
  if (kind === "unreadable flow values") return t("{n} unreadable flow values not imported", { n });
  if (kind === "app settings") return t("{n} app settings not imported", { n });
  return t("{n} {kind} not imported", { n, kind });
}

export class Builder {
  days = new Map<ISODate, DayEntry>();
  custom = new Map<string, CustomTag>();
  skippedRows = 0;
  private notes = new Map<string, number>();
  private now = Date.now();

  /** Record that some data of one kind was not imported. */
  skip(kind: string, n = 1) {
    this.notes.set(kind, (this.notes.get(kind) ?? 0) + n);
  }
  skipRow() { this.skippedRows++; }

  day(date: ISODate): DayEntry | null {
    let e = this.days.get(date);
    if (!e) {
      if (this.days.size >= MAX_DAYS) { this.skipRow(); return null; }
      e = { date, tags: [], updatedAt: this.now };
      this.days.set(date, e);
    }
    return e;
  }

  /** Keeps the heaviest flow when several records name one day. */
  flow(date: ISODate, flow: Flow) {
    const e = this.day(date);
    if (e && (!e.flow || FLOW_RANK[flow] > FLOW_RANK[e.flow])) e.flow = flow;
  }

  tag(date: ISODate, id: string) {
    const e = this.day(date);
    if (e && !e.tags.includes(id) && e.tags.length < 200) e.tags.push(id);
  }

  /** Adds a built-in tag when the label matches one, else a custom tag in the "imported" category. */
  label(date: ISODate, label: string) {
    const text = label.trim().slice(0, MAX_LABEL);
    if (!text) return;
    const id = matchTag(text);
    if (id) return this.tag(date, id);
    const slug = text.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40) || "x";
    const cid = "custom." + slug;
    if (!this.custom.has(cid) && this.custom.size < 500) {
      this.custom.set(cid, { id: cid, label: text, category: "imported", createdAt: this.now });
    }
    if (this.custom.has(cid)) this.tag(date, cid);
  }

  bbt(date: ISODate, v: unknown) {
    const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v.trim().replace(",", ".")) : NaN;
    if (!Number.isFinite(n) || n < 30 || n > 45) return;
    const e = this.day(date);
    if (e) e.bbt = n;
  }

  note(date: ISODate, v: unknown) {
    if (typeof v !== "string" || !v.trim()) return;
    const e = this.day(date);
    if (e) e.note = (e.note ? e.note + "\n" : "") .concat(v.trim()).slice(0, MAX_NOTE);
  }

  finish(source: string): { source: string; data: { days: DayEntry[]; customTags: CustomTag[] }; skipped: string[]; skippedRows: number } | null {
    if (this.days.size === 0) return null;
    const skipped: string[] = [];
    if (this.skippedRows > 0) skipped.push(t("{n} rows with an invalid or missing date", { n: this.skippedRows }));
    for (const [kind, n] of [...this.notes].sort((a, b) => b[1] - a[1])) skipped.push(skipNote(kind, n));
    const days = [...this.days.values()].sort((a, b) => a.date.localeCompare(b.date));
    return { source, data: { days, customTags: [...this.custom.values()] }, skipped, skippedRows: this.skippedRows };
  }
}
