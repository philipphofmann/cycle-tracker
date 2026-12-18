import { t } from "../i18n/index.svelte";

/** Built-in tracking categories. Ids are stable and stored in data. Labels can change. */
export interface TagDef { id: string; label: string; /** The tag has an intensity from 1 to 3. */ scaled?: boolean }
export interface Category {
  id: string;
  label: string;
  tags: TagDef[];
  modes?: string[];
  /** Every tag, and every custom tag, has an intensity. */
  scaled?: boolean;
  /** Hidden in the log sheet until the user shows it. */
  optional?: boolean;
}

const mk = (cat: string, items: Record<string, string>, scaled: string[] = []): TagDef[] =>
  Object.entries(items).map(([k, label]) => ({ id: `${cat}.${k}`, label, ...(scaled.includes(k) ? { scaled: true } : {}) }));

export const CATEGORIES: Category[] = [
  { id: "pain", label: "Pain", scaled: true, tags: mk("pain", { cramps: "Cramps", headache: "Headache", backache: "Lower back", breasts: "Tender breasts", ovulation: "Ovulation pain", joints: "Joints" }) },
  { id: "mood", label: "Mood", tags: mk("mood", { happy: "Happy", calm: "Calm", sensitive: "Sensitive", sad: "Sad", anxious: "Anxious", irritable: "Irritable", pms: "PMS" }) },
  { id: "energy", label: "Energy", tags: mk("energy", { high: "Energized", normal: "Normal", low: "Low energy", exhausted: "Exhausted" }) },
  { id: "sleep", label: "Sleep", tags: mk("sleep", { good: "Slept well", short: "Too little", restless: "Restless", insomnia: "Insomnia" }) },
  { id: "body", label: "Body", tags: mk("body", { bloating: "Bloating", nausea: "Nausea", cravings: "Cravings", hot_flash: "Hot flash", night_sweat: "Night sweats" }, ["bloating", "nausea", "hot_flash", "night_sweat"]) },
  { id: "digestion", label: "Digestion", tags: mk("digestion", { great: "Great", constipated: "Constipated", diarrhea: "Diarrhea", gassy: "Gassy" }) },
  { id: "discharge", label: "Discharge", tags: mk("discharge", { none: "None", sticky: "Sticky", creamy: "Creamy", egg_white: "Egg white", watery: "Watery", unusual: "Unusual" }) },
  { id: "sex", label: "Sex & drive", tags: mk("sex", { protected: "Protected", unprotected: "Unprotected", withdrawal: "Withdrawal", high_drive: "High drive", low_drive: "Low drive", solo: "Solo" }) },
  { id: "tests", label: "Tests", tags: mk("tests", { ovu_pos: "Ovulation test +", ovu_neg: "Ovulation test −", preg_pos: "Pregnancy test +", preg_neg: "Pregnancy test −" }) },
  { id: "meds", label: "Pills & meds", tags: mk("meds", { pill_taken: "Pill taken", pill_missed: "Pill missed", painkiller: "Painkiller", antibiotic: "Antibiotic", supplement: "Supplement" }) },
  { id: "activity", label: "Activity", tags: mk("activity", { run: "Running", yoga: "Yoga", strength: "Strength", walk: "Walk", rest: "Rest day" }) },
  { id: "peri", label: "Perimenopause", modes: ["perimenopause"], tags: mk("peri", { brain_fog: "Brain fog", dryness: "Dryness", palpitations: "Palpitations", memory: "Memory lapses", chills: "Chills" }) },
  { id: "products", label: "Period products", optional: true, tags: mk("products", { tampon: "Tampon", pad: "Pad", cup: "Cup", underwear: "Period underwear", liner: "Liner" }) },
  // body.acne keeps its stored id. Only its place in the sheet moved.
  { id: "skin", label: "Skin", optional: true, tags: [
    ...mk("skin", { good: "Good skin", oily: "Oily", dry: "Dry" }),
    { id: "body.acne", label: "Skin breakout" },
  ] },
  { id: "mind", label: "Mind", optional: true, tags: mk("mind", { focused: "Focused", distracted: "Distracted", stressed: "Stressed out", motivated: "Motivated" }) },
  { id: "ailment", label: "Ailment", optional: true, tags: mk("ailment", { cold: "Cold", allergy: "Allergy", fever: "Fever", injury: "Injury" }) },
  { id: "sleephours", label: "Sleep duration", optional: true, tags: mk("sleephours", { under6: "Under 6 hours", h6to8: "6 to 8 hours", over8: "Over 8 hours" }) },
  { id: "supplements", label: "Supplements", optional: true, tags: mk("supplements", { iron: "Iron", vitamin_d: "Vitamin D", magnesium: "Magnesium", folic_acid: "Folic acid", omega3: "Omega 3" }) },
  { id: "vulva", label: "Vulva and vagina", optional: true, tags: mk("vulva", { itching: "Itching", burning: "Burning", dryness: "Dryness", odor: "Unusual odor" }) },
  { id: "urine", label: "Urine", optional: true, tags: mk("urine", { frequent: "Frequent", urgent: "Urgent", burning: "Burning" }) },
];

/** Category ids hidden in the log sheet. Without a saved choice, the optional categories are hidden. */
export function hiddenCategoryIds(stored: string[] | undefined): string[] {
  return Array.isArray(stored) ? stored : CATEGORIES.filter((c) => c.optional).map((c) => c.id);
}

/** True when a tag has an intensity. Custom tags follow their category. */
export function isScaled(id: string, custom: { id: string; category: string }[] = []): boolean {
  const def = byId.get(id);
  if (def) return !!def.scaled || !!CATEGORIES.find((c) => c.tags.includes(def))?.scaled;
  const cat = custom.find((c) => c.id === id)?.category;
  return !!CATEGORIES.find((c) => c.id === cat)?.scaled;
}

const byId = new Map(CATEGORIES.flatMap((c) => c.tags.map((tag) => [tag.id, tag] as const)));

export function tagLabel(id: string, custom: { id: string; label: string }[] = []): string {
  const def = byId.get(id);
  if (def) return t(def.label);
  return custom.find((c) => c.id === id)?.label ?? id;
}
