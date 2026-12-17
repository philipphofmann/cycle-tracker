// Generic CSV with a date column and a flow or period column. This is a best-effort guess,
// based on common header names. The app's own CSV export (date, flow, bbt, tags, note) also fits.

import type { Flow } from "../core/model";
import type { ForeignImport } from "./index";
import { Builder, csvRows, readDate } from "./shared";

const DATE_NAMES = ["date", "day", "datum", "tag"];
const FLOW_NAMES = ["flow", "period", "bleeding", "menstruation", "blutung", "periode", "menses"];
const WORDS = new Map<string, Flow | null>([
  ["spotting", "spotting"], ["spot", "spotting"], ["schmierblutung", "spotting"],
  ["light", "light"], ["leicht", "light"], ["low", "light"], ["l", "light"],
  ["medium", "medium"], ["mittel", "medium"], ["normal", "medium"], ["moderate", "medium"], ["m", "medium"],
  ["heavy", "heavy"], ["stark", "heavy"], ["high", "heavy"], ["h", "heavy"], ["very_heavy", "heavy"],
  ["yes", "medium"], ["y", "medium"], ["true", "medium"], ["ja", "medium"], ["x", "medium"],
  ["1", "light"], ["2", "medium"], ["3", "heavy"], ["4", "heavy"],
  ["no", null], ["n", null], ["false", null], ["nein", null], ["none", null], ["0", null],
]);

/** null means no bleeding, undefined means unreadable. */
function flowOf(v: string): Flow | null | undefined {
  const k = v.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (!k) return null;
  return WORDS.get(k);
}

export function parseGenericCsv(text: string): ForeignImport | null {
  const first = text.split("\n", 1)[0] ?? "";
  const count = (c: string) => first.split(c).length - 1;
  const delimiter = count(";") > count(",") ? ";" : count("\t") > count(",") ? "\t" : ",";
  const rows = csvRows(text, delimiter);
  if (!rows || rows.length < 2) return null;
  const header = rows[0].map((h) => h.trim().toLowerCase());
  const find = (names: string[]) => header.findIndex((h) => names.includes(h));
  const di = find(DATE_NAMES), fi = find(FLOW_NAMES);
  if (di < 0 || fi < 0) return null;
  const bi = find(["bbt", "temperature", "temp"]), ni = find(["note", "notes", "notiz"]), ti = find(["tags", "symptoms", "symptome"]);
  const b = new Builder();
  for (const row of rows.slice(1)) {
    if (row.every((c) => !c.trim())) continue;
    const d = readDate(row[di]);
    if (!d) { b.skipRow(); continue; }
    const f = flowOf(row[fi] ?? "");
    if (f === undefined) { b.skip("unreadable flow values"); b.day(d); }
    else if (f) b.flow(d, f);
    if (bi >= 0) b.bbt(d, row[bi]);
    if (ni >= 0) b.note(d, row[ni]);
    if (ti >= 0) for (const l of (row[ti] ?? "").split(/[;|]/)) b.label(d, l);
  }
  return b.finish("CSV");
}
