/** Built-in tracking categories. Ids are stable and stored in data. Labels can change. */
export interface TagDef { id: string; label: string }
export interface Category { id: string; label: string; tags: TagDef[]; modes?: string[] }

const t = (cat: string, items: Record<string, string>): TagDef[] =>
  Object.entries(items).map(([k, label]) => ({ id: `${cat}.${k}`, label }));

export const CATEGORIES: Category[] = [
  { id: "pain", label: "Pain", tags: t("pain", { cramps: "Cramps", headache: "Headache", backache: "Lower back", breasts: "Tender breasts", ovulation: "Ovulation pain", joints: "Joints" }) },
  { id: "mood", label: "Mood", tags: t("mood", { happy: "Happy", calm: "Calm", sensitive: "Sensitive", sad: "Sad", anxious: "Anxious", irritable: "Irritable", pms: "PMS" }) },
  { id: "energy", label: "Energy", tags: t("energy", { high: "Energized", normal: "Normal", low: "Low energy", exhausted: "Exhausted" }) },
  { id: "sleep", label: "Sleep", tags: t("sleep", { good: "Slept well", short: "Too little", restless: "Restless", insomnia: "Insomnia" }) },
  { id: "body", label: "Body", tags: t("body", { bloating: "Bloating", acne: "Skin breakout", nausea: "Nausea", cravings: "Cravings", hot_flash: "Hot flash", night_sweat: "Night sweats" }) },
  { id: "digestion", label: "Digestion", tags: t("digestion", { great: "Great", constipated: "Constipated", diarrhea: "Diarrhea", gassy: "Gassy" }) },
  { id: "discharge", label: "Discharge", tags: t("discharge", { none: "None", sticky: "Sticky", creamy: "Creamy", egg_white: "Egg white", watery: "Watery", unusual: "Unusual" }) },
  { id: "sex", label: "Sex & drive", tags: t("sex", { protected: "Protected", unprotected: "Unprotected", withdrawal: "Withdrawal", high_drive: "High drive", low_drive: "Low drive", solo: "Solo" }) },
  { id: "tests", label: "Tests", tags: t("tests", { ovu_pos: "Ovulation test +", ovu_neg: "Ovulation test −", preg_pos: "Pregnancy test +", preg_neg: "Pregnancy test −" }) },
  { id: "meds", label: "Pills & meds", tags: t("meds", { pill_taken: "Pill taken", pill_missed: "Pill missed", painkiller: "Painkiller", antibiotic: "Antibiotic", supplement: "Supplement" }) },
  { id: "activity", label: "Activity", tags: t("activity", { run: "Running", yoga: "Yoga", strength: "Strength", walk: "Walk", rest: "Rest day" }) },
  { id: "peri", label: "Perimenopause", modes: ["perimenopause"], tags: t("peri", { brain_fog: "Brain fog", dryness: "Dryness", palpitations: "Palpitations", memory: "Memory lapses", chills: "Chills" }) },
];

const byId = new Map(CATEGORIES.flatMap((c) => c.tags.map((tag) => [tag.id, tag] as const)));

export function tagLabel(id: string, custom: { id: string; label: string }[] = []): string {
  return byId.get(id)?.label ?? custom.find((c) => c.id === id)?.label ?? id;
}
