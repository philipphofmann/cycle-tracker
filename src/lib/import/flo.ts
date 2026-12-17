// Flo export. The JSON holds operationalData.cycles[] with period_start_date, period_end_date
// and period_intensity (a JSON string mapping the zero-based day of the period to 1 light, 2 medium, 3 heavy).
// Source: the MIT Tide PWA, src/data/otherApps.ts, readFloCycles,
// https://github.com/simonvanlierde/tide  License: MIT, Copyright (c) 2026 Simon van Lierde.
// and Mensinator (MIT), FloImport.kt, https://github.com/EmmaTellblom/Mensinator
// Both read the same fields. Flo publishes no format description.

import type { Flow } from "../core/model";
import { addDays, today } from "../core/dates";
import type { ForeignImport } from "./index";
import { Builder, isObject, readDate } from "./shared";

/** A runaway end date would otherwise paint weeks of bleeding. */
const MAX_PERIOD_DAYS = 15;
const FLO_FLOW: Record<string, Flow> = { "1": "light", "2": "medium", "3": "heavy" };

function intensity(v: unknown): Record<string, unknown> {
  try {
    const p: unknown = typeof v === "string" ? JSON.parse(v) : v;
    return isObject(p) ? p : {};
  } catch { return {}; }
}

export function parseFlo(parsed: unknown): ForeignImport | null {
  if (!isObject(parsed) || !isObject(parsed.operationalData)) return null;
  const cycles = parsed.operationalData.cycles;
  if (!Array.isArray(cycles)) return null;
  const b = new Builder();
  const now = today();
  for (const c of cycles) {
    if (!isObject(c)) { b.skipRow(); continue; }
    const start = readDate(c.period_start_date);
    if (!start || start > now) { b.skipRow(); continue; }
    let end = readDate(c.period_end_date) ?? start;
    if (end < start) end = start;
    if (end > now) end = now;
    const cap = addDays(start, MAX_PERIOD_DAYS - 1);
    if (end > cap) { end = cap; b.skip("days beyond a 15 day period"); }
    const levels = intensity(c.period_intensity);
    for (let d = start, i = 0; d <= end; d = addDays(d, 1), i++) b.flow(d, FLO_FLOW[String(levels[i])] ?? "medium");
  }
  for (const [k, v] of Object.entries(parsed.operationalData)) {
    if (k !== "cycles" && Array.isArray(v) && v.length > 0) b.skip(k + " records");
  }
  return b.finish("Flo");
}
