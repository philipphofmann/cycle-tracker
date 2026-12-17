// Mensinator JSON export, one array of row objects per database table
// (periods, symptoms, symptom_date, ovulations, app_settings). Every value is a string.
// Source: MensinatorExportImport.kt, https://github.com/EmmaTellblom/Mensinator  License: MIT, Copyright (c) 2024 Emma Tellblom.
// The flow symptom names follow the MIT Tide PWA, src/data/otherApps.ts, readMensinator,
// https://github.com/simonvanlierde/tide  License: MIT, Copyright (c) 2026 Simon van Lierde.

import type { Flow } from "../core/model";
import type { ForeignImport } from "./index";
import { Builder, humanize, isObject, readDate } from "./shared";

const FLOW = new Map<string, Flow>([["Heavy_Flow", "heavy"], ["Medium_Flow", "medium"], ["Light_Flow", "light"]]);

export function parseMensinator(parsed: unknown): ForeignImport | null {
  if (!isObject(parsed) || !Array.isArray(parsed.periods) || !Array.isArray(parsed.symptom_date)) return null;
  const rows = (k: unknown): Record<string, unknown>[] => (Array.isArray(k) ? k.filter(isObject) : []);
  const b = new Builder();
  const names = new Map<string, string>();
  for (const s of rows(parsed.symptoms)) if (typeof s.symptom_name === "string") names.set(String(s.id), s.symptom_name);
  const noLevel = new Set<string>();
  for (const p of parsed.periods) {
    const d = isObject(p) ? readDate(p.date) : null;
    if (!d) { b.skipRow(); continue; }
    b.day(d);
    noLevel.add(d);
  }
  for (const r of rows(parsed.symptom_date)) {
    const d = readDate(r.symptom_date);
    const name = names.get(String(r.symptom_id));
    if (!d || !name) { b.skipRow(); continue; }
    const f = FLOW.get(name);
    if (f) { b.flow(d, f); noLevel.delete(d); }
    else b.label(d, humanize(name));
  }
  // A period day without a flow symptom has no recorded level, so it counts as medium.
  for (const d of noLevel) b.flow(d, "medium");
  for (const o of rows(parsed.ovulations)) {
    const d = readDate(o.date);
    if (!d) { b.skipRow(); continue; }
    b.label(d, "Ovulation day");
  }
  if (rows(parsed.app_settings).length > 0) b.skip("app settings");
  return b.finish("Mensinator");
}
