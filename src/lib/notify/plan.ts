// The reminder plan. The page writes it. The service worker reads it and shows the notifications.
import { addDays, diffDays, today as localToday, type ISODate } from "../core/dates";
import { clearAll, readPlan, readShown, writePlan, type PlanItem } from "./db";
import { EXTRA_KEY, parseConfig, reminderDates } from "../contraception/contraception";

export type { PlanItem } from "./db";

export const DEFAULT_TITLE = "Heads-up";
export const DEFAULT_BODY = "Check your app";
/**
 * Neutral text in the app language. The service worker imports this file, so it cannot import the i18n module.
 * It reads the language the same way i18n does. The same German text is also in i18n/de/settings.ts for the test notification.
 */
export function planText(): { title: string; body: string } {
  let lang = "";
  try { lang = localStorage.getItem("lang") ?? ""; } catch { /* no storage */ }
  if (lang !== "en" && lang !== "de") lang = typeof navigator !== "undefined" && navigator.language.toLowerCase().startsWith("de") ? "de" : "en";
  return lang === "de" ? { title: "Kurzer Hinweis", body: "Schau in deine App" } : { title: DEFAULT_TITLE, body: DEFAULT_BODY };
}
/** A reminder that is more than this many days late is dropped. */
export const MAX_LATE_DAYS = 1;

interface Source {
  predictions: { start: ISODate }[];
  settings: { reminderLeadDays: number };
  /** Feature data. The birth control setting adds dated reminders with the same neutral text. */
  extras?: Record<string, unknown>;
}

/** One reminder per predicted period, lead days before the start. Dates before from are skipped. */
export function buildPlan(
  predictions: { start: ISODate }[],
  leadDays: number,
  from: ISODate,
  text: { title?: string; body?: string } = {},
): PlanItem[] {
  const lead = Number.isFinite(leadDays) ? Math.max(0, Math.round(leadDays)) : 0;
  const seen = new Set<ISODate>();
  const out: PlanItem[] = [];
  for (const p of predictions) {
    const date = addDays(p.start, -lead);
    if (date < from || seen.has(date)) continue;
    seen.add(date);
    out.push({ date, title: text.title ?? DEFAULT_TITLE, body: text.body ?? DEFAULT_BODY });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Plan items that are due today or up to MAX_LATE_DAYS late and not shown yet. */
export function dueItems(plan: PlanItem[], shown: Set<ISODate>, now: ISODate): PlanItem[] {
  return plan.filter((i) => !shown.has(i.date) && i.date <= now && diffDays(i.date, now) <= MAX_LATE_DAYS);
}

/** Rewrites the stored plan from app state. Call it after data or settings change. */
export async function syncPlan(source: Source, now: ISODate = localToday()): Promise<PlanItem[]> {
  const text = planText();
  const plan = buildPlan(source.predictions, source.settings.reminderLeadDays, now, text);
  // The plan has one item per date. A birth control reminder on a date that already has one adds nothing.
  const taken = new Set(plan.map((i) => i.date));
  for (const date of reminderDates(parseConfig(source.extras?.[EXTRA_KEY]), now)) {
    if (!taken.has(date)) { taken.add(date); plan.push({ date, title: text.title, body: text.body }); }
  }
  plan.sort((a, b) => a.date.localeCompare(b.date));
  await writePlan(plan, addDays(now, -30));
  return plan;
}

/** Removes the stored plan, for example when the user turns reminders off. */
export async function clearPlan(): Promise<void> { await clearAll(); }

export { readPlan, readShown };
