// Clue export. The current format is measurements.json, a flat array of dated entries.
// A legacy backup is { data: [{ day, period, ... }] }.
// Source: the MIT Tide PWA, src/data/otherApps.ts, readClueMeasurements and readClueLegacy,
// https://github.com/simonvanlierde/tide  License: MIT, Copyright (c) 2026 Simon van Lierde.
// The period shape is also read by Mensinator (MIT), ClueImport.kt:
// https://github.com/EmmaTellblom/Mensinator
// The shape of non-period entries and the tag mapping below are guesses.

import type { Flow } from "../core/model";
import type { ForeignImport } from "./index";
import { Builder, isObject, readDate } from "./shared";

/** "none" is not bleeding. "very_heavy" has no level above heavy. An unknown word still marks a bleeding day. */
function clueFlow(option: unknown): Flow | undefined {
  if (option === "none") return undefined;
  if (option === "very_heavy") return "heavy";
  if (option === "spotting" || option === "light" || option === "medium" || option === "heavy") return option;
  return "medium";
}

/** Guess. "type.option" or "option" to built-in tag id. */
const MAP: Record<string, string> = {
  "pain.cramps": "pain.cramps", "pain.headache": "pain.headache", "pain.back_pain": "pain.backache",
  "pain.backache": "pain.backache", "pain.tender_breasts": "pain.breasts", "pain.ovulation": "pain.ovulation",
  "pain.ovulation_pain": "pain.ovulation", "pain.joint_pain": "pain.joints",
  happy: "mood.happy", sad: "mood.sad", sensitive: "mood.sensitive", anxious: "mood.anxious",
  irritated: "mood.irritable", irritable: "mood.irritable", calm: "mood.calm",
  energized: "energy.high", low_energy: "energy.low", exhausted: "energy.exhausted",
  bloated: "body.bloating", gassy: "digestion.gassy", constipated: "digestion.constipated", diarrhea: "digestion.diarrhea",
  nauseated: "body.nausea", sticky: "discharge.sticky", creamy: "discharge.creamy", egg_white: "discharge.egg_white",
  watery: "discharge.watery", protected_sex: "sex.protected", unprotected_sex: "sex.unprotected",
  withdrawal_sex: "sex.withdrawal", high_sex_drive: "sex.high_drive", ovulation_positive: "tests.ovu_pos",
  ovulation_negative: "tests.ovu_neg", pregnancy_positive: "tests.preg_pos", pregnancy_negative: "tests.preg_neg",
};

function options(value: unknown): string[] {
  const list = Array.isArray(value) ? value : [value];
  const out: string[] = [];
  for (const v of list) {
    const o = isObject(v) ? v.option : v;
    if (typeof o === "string" && o) out.push(o);
  }
  return out;
}

export function parseClue(parsed: unknown): ForeignImport | null {
  const b = new Builder();
  let entries: unknown[];
  let legacy = false;
  if (Array.isArray(parsed)) entries = parsed;
  else if (isObject(parsed) && Array.isArray(parsed.data)) { entries = parsed.data; legacy = true; }
  else return null;
  for (const e of entries) {
    if (!isObject(e)) { b.skipRow(); continue; }
    const date = readDate(legacy ? e.day : e.date);
    if (!date) { b.skipRow(); continue; }
    if (legacy) {
      if (typeof e.period === "string") { const f = clueFlow(e.period); if (f) b.flow(date, f); }
      for (const [k, v] of Object.entries(e)) {
        if (k === "day" || k === "period") continue;
        if (Array.isArray(v) ? v.length : isObject(v) ? Object.keys(v).length : v) b.skip(k + " records");
      }
      continue;
    }
    const type = typeof e.type === "string" ? e.type : "";
    if (type === "period") {
      const v = e.value;
      const f = clueFlow(isObject(v) ? v.option : v);
      if (f) b.flow(date, f);
    } else if (type === "spotting") b.flow(date, "spotting");
    else if (type === "temperature" && typeof e.value === "number") b.bbt(date, e.value);
    else if (type && e.value !== undefined) {
      const opts = options(e.value);
      if (opts.length === 0) { b.skip(type + " records"); continue; }
      for (const o of opts) {
        const id = MAP[type + "." + o] ?? MAP[o];
        if (id) b.tag(date, id);
        else b.label(date, o.replace(/_/g, " "));
      }
    } else if (type) b.skip(type + " records");
  }
  return b.finish("Clue");
}
