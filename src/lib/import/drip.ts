// drip CSV export, one row per day, one column per dotted field.
// Column names and the bleeding scale come from the drip source (GPL, so no code is copied):
// https://gitlab.com/bloodyhealth/drip  (export-to-csv.js, schemas)
// The reading logic follows the MIT Tide PWA, src/data/otherApps.ts, readDripCsv:
// https://github.com/simonvanlierde/tide  License: MIT, Copyright (c) 2026 Simon van Lierde.
// Fields marked "guess" have no documentation and follow the column names only.

import type { Flow } from "../core/model";
import type { ForeignImport } from "./index";
import { Builder, csvRows, readDate } from "./shared";

/** bleeding.value: 0 spotting, 1 light, 2 medium, 3 heavy. */
const FLOW: Record<string, Flow> = { "0": "spotting", "1": "light", "2": "medium", "3": "heavy" };

/** Column to built-in tag id, or to a label for a custom tag. */
const TAGS: Record<string, { id?: string; label?: string }> = {
  "pain.cramps": { id: "pain.cramps" },
  "pain.ovulationPain": { id: "pain.ovulation" },
  "pain.headache": { id: "pain.headache" },
  "pain.backache": { id: "pain.backache" },
  "pain.nausea": { id: "body.nausea" },
  "pain.tenderBreasts": { id: "pain.breasts" },
  "pain.migraine": { label: "Migraine" },
  "pain.other": { label: "Other pain" },
  "mood.happy": { id: "mood.happy" },
  "mood.sad": { id: "mood.sad" },
  "mood.anxious": { id: "mood.anxious" },
  "mood.balanced": { id: "mood.calm" },
  "mood.energetic": { id: "energy.high" },
  "mood.fatigue": { id: "energy.low" },
  "mood.stressed": { label: "Stressed" },
  "mood.fine": { label: "Fine" },
  "mood.angry": { label: "Angry" },
  "mood.other": { label: "Other mood" },
  "sex.solo": { id: "sex.solo" },
  "sex.partner": { label: "Sex with partner" },
  "sex.condom": { id: "sex.protected" },
  "sex.none": { id: "sex.unprotected" },
  "sex.pill": { label: "Contraception: pill" },
  "sex.iud": { label: "Contraception: IUD" },
  "sex.patch": { label: "Contraception: patch" },
  "sex.ring": { label: "Contraception: ring" },
  "sex.implant": { label: "Contraception: implant" },
  "sex.diaphragm": { label: "Contraception: diaphragm" },
  "sex.other": { label: "Contraception: other" },
};

const truthy = (v: string | undefined) => !!v && v.trim().toLowerCase() === "true";

export function parseDrip(text: string): ForeignImport | null {
  const rows = csvRows(text);
  if (!rows || rows.length < 1) return null;
  const header = rows[0].map((h) => h.trim());
  const col = (n: string) => header.indexOf(n);
  const date = col("date");
  if (date < 0 || col("bleeding.value") < 0) return null;
  const b = new Builder();
  const flowCol = col("bleeding.value"), exclCol = col("bleeding.exclude");
  const tempCol = col("temperature.value"), tempEx = col("temperature.exclude");
  const noteCol = col("note.value"), desireCol = col("desire.value"), textureCol = col("mucus.texture");
  const cervixCols = header.flatMap((h, i) => (h.startsWith("cervix.") && !h.endsWith(".exclude") ? [i] : []));
  for (const row of rows.slice(1)) {
    if (row.length === 1 && row[0] === "") continue;
    const d = row.length === header.length ? readDate(row[date]) : null;
    if (!d) { b.skipRow(); continue; }
    const flow = FLOW[(row[flowCol] ?? "").trim()];
    if (flow) b.flow(d, truthy(row[exclCol]) ? "spotting" : flow);
    if (tempCol >= 0 && !truthy(row[tempEx])) b.bbt(d, row[tempCol]);
    if (noteCol >= 0) b.note(d, row[noteCol]);
    for (const [name, def] of Object.entries(TAGS)) {
      const i = col(name);
      if (i >= 0 && truthy(row[i])) { if (def.id) b.tag(d, def.id); else b.label(d, def.label!); }
    }
    // guess: desire 0 low, 2 high. mucus.texture 1 creamy, 2 egg white.
    const desire = desireCol >= 0 ? row[desireCol]?.trim() : "";
    if (desire === "2") b.tag(d, "sex.high_drive");
    else if (desire === "0") b.tag(d, "sex.low_drive");
    const tex = textureCol >= 0 ? row[textureCol]?.trim() : "";
    if (tex === "1") b.tag(d, "discharge.creamy");
    else if (tex === "2") b.tag(d, "discharge.egg_white");
    if (cervixCols.some((i) => row[i]?.trim())) b.skip("cervix records");
  }
  return b.finish("drip");
}
