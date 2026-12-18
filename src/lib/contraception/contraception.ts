// Birth control schedules other than the pill. Pure date math on "YYYY-MM-DD" strings.
// The service worker imports this file through notify/plan.ts, so it imports only core/dates.

import { addDays, diffDays, isISODate, type ISODate } from "../core/dates";

export type Method = "hormonal-iud" | "copper-iud" | "implant" | "ring" | "patch" | "injection";

export interface BirthControlConfig {
  method: Method;
  /**
   * Ring and patch: the day the current ring or patch went on.
   * Injection: the day of the last injection.
   * Implant and IUD: the day of insertion.
   */
  start: ISODate;
  /** Ring only. One ring for four weeks with no break. */
  continuous: boolean;
  /** Edited replace date for implant and IUD. Null means the default. */
  replaceOn: ISODate | null;
  /** Edited check-up date for an IUD. Null means the default. */
  checkOn: ISODate | null;
  /** True when the plan for local reminders includes the next change. */
  remind: boolean;
}

export const EXTRA_KEY = "contraception";

export const METHODS: { id: Method; label: string; hint: string }[] = [
  { id: "hormonal-iud", label: "Hormonal IUD", hint: "Replace after about 5 years" },
  { id: "copper-iud", label: "Copper IUD", hint: "Replace after about 10 years" },
  { id: "implant", label: "Implant", hint: "Replace after about 3 years" },
  { id: "ring", label: "Vaginal ring", hint: "3 weeks in, 1 week out" },
  { id: "patch", label: "Patch", hint: "Change weekly for 3 weeks, then 1 patch-free week" },
  { id: "injection", label: "Injection", hint: "Every 13 weeks" },
];

/**
 * Default years until replacement. These vary by product and country, so they are only a starting point.
 * The user can change every date, and the app follows what the user enters.
 */
export const DEFAULT_YEARS: Partial<Record<Method, number>> = { "hormonal-iud": 5, "copper-iud": 10, implant: 3 };

/** Days between injections. Some products allow a longer window. The user can enter the date of each injection. */
export const INJECTION_DAYS = 13 * 7;
/** Ring and patch cycles last four weeks. A continuous ring is changed every four weeks. */
export const CYCLE_DAYS = 28;
const IN_DAYS = 21;

export const METHOD_IDS: Method[] = METHODS.map((m) => m.id);
export const isIud = (m: Method) => m === "hormonal-iud" || m === "copper-iud";
export const isLongTerm = (m: Method) => isIud(m) || m === "implant";

/** Returns a valid config or null for stored data that is broken. */
export function parseConfig(v: unknown): BirthControlConfig | null {
  if (!v || typeof v !== "object") return null;
  const c = v as Partial<BirthControlConfig>;
  if (!METHOD_IDS.includes(c.method as Method)) return null;
  if (!isISODate(c.start)) return null;
  return {
    method: c.method as Method,
    start: c.start,
    continuous: c.continuous === true,
    replaceOn: isISODate(c.replaceOn) ? c.replaceOn : null,
    checkOn: isISODate(c.checkOn) ? c.checkOn : null,
    remind: c.remind !== false,
  };
}

/** Adds whole years. 29 February becomes 28 February in a year with no leap day. */
export function addYears(d: ISODate, n: number): ISODate {
  const [y, m, day] = d.split("-").map(Number);
  const ny = y + n;
  const leap = (ny % 4 === 0 && ny % 100 !== 0) || ny % 400 === 0;
  const nd = m === 2 && day === 29 && !leap ? 28 : day;
  return `${String(ny).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(nd).padStart(2, "0")}`;
}

/** Default replace date for implant and IUD, or null for other methods. */
export function defaultReplace(method: Method, start: ISODate): ISODate | null {
  const years = DEFAULT_YEARS[method];
  return years ? addYears(start, years) : null;
}

export function replaceDate(cfg: BirthControlConfig): ISODate | null {
  return cfg.replaceOn ?? defaultReplace(cfg.method, cfg.start);
}

/** The default check-up is the yearly anniversary of insertion that comes next, before the replace date. */
export function defaultCheck(cfg: Pick<BirthControlConfig, "method" | "start" | "replaceOn">, from: ISODate): ISODate | null {
  if (!isIud(cfg.method)) return null;
  const end = cfg.replaceOn ?? defaultReplace(cfg.method, cfg.start);
  for (let k = 1; k <= 12; k++) {
    const d = addYears(cfg.start, k);
    if (end && d >= end) return null;
    if (d >= from) return d;
  }
  return null;
}

export function checkDate(cfg: BirthControlConfig, from: ISODate): ISODate | null {
  return cfg.checkOn ?? defaultCheck(cfg, from);
}

export type Kind =
  | "ring-in" | "ring-out" | "ring-change"
  | "patch-on" | "patch-change" | "patch-off"
  | "injection" | "check" | "replace";

export interface Action {
  kind: Kind;
  date: ISODate;
  /** Days from the given day. Negative when the date has passed. */
  inDays: number;
}

const act = (kind: Kind, date: ISODate, today: ISODate): Action => ({ kind, date, inDays: diffDays(today, date) });

/** Ring and patch events in the four week cycles that start at cfg.start, from the given day on and within the horizon. */
function cyclic(cfg: BirthControlConfig, today: ISODate, horizon: number): Action[] {
  const out: Action[] = [];
  const end = addDays(today, horizon);
  const plan: { off: number; kind: Kind }[] =
    cfg.method === "patch"
      ? [{ off: 7, kind: "patch-change" }, { off: 14, kind: "patch-change" }, { off: 21, kind: "patch-off" }]
      : cfg.continuous ? [] : [{ off: IN_DAYS, kind: "ring-out" }];
  const back = cfg.method === "patch" ? "patch-on" : cfg.continuous ? "ring-change" : "ring-in";
  const first = cfg.method === "patch" ? "patch-on" : "ring-in";
  const k0 = Math.max(0, Math.floor(diffDays(cfg.start, today) / CYCLE_DAYS) - 1);
  for (let k = k0; k < k0 + 40; k++) {
    const base = addDays(cfg.start, k * CYCLE_DAYS);
    const items = [...(k === 0 ? [{ off: 0, kind: first as Kind }] : []), ...plan.map((p) => ({ off: p.off, kind: p.kind }))];
    // The next cycle starts a ring or patch again.
    items.push({ off: CYCLE_DAYS, kind: back as Kind });
    for (const it of items) {
      const date = addDays(base, it.off);
      if (date < today) continue;
      if (date > end) return out.sort((a, b) => a.date.localeCompare(b.date));
      out.push(act(it.kind, date, today));
    }
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Dated actions the user can act on. Ring and patch list the events inside the horizon.
 * Injection, implant and IUD list the next dates, and a date that has passed stays in the list with a negative inDays.
 */
export function actions(cfg: BirthControlConfig, today: ISODate, horizon = 70): Action[] {
  switch (cfg.method) {
    case "ring":
    case "patch":
      return cyclic(cfg, today, horizon);
    case "injection":
      return [act("injection", addDays(cfg.start, INJECTION_DAYS), today)];
    default: {
      const out: Action[] = [];
      const check = checkDate(cfg, today);
      // A check-up date that has passed counts as done.
      if (check && check >= today) out.push(act("check", check, today));
      const rep = replaceDate(cfg);
      if (rep) out.push(act("replace", rep, today));
      return out.sort((a, b) => a.date.localeCompare(b.date));
    }
  }
}

/** The next action. When every date has passed, the last one that has passed. Null when there is none. */
export function nextAction(cfg: BirthControlConfig, today: ISODate): Action | null {
  const list = actions(cfg, today);
  return list.find((a) => a.inDays >= 0) ?? list[list.length - 1] ?? null;
}

/** Days before the date that the reminder shows. Long term methods get more notice. */
export function leadDays(kind: Kind): number {
  if (kind === "replace" || kind === "check") return 14;
  if (kind === "injection") return 3;
  return 0;
}

/** Reminder dates for the notification plan. Dates before from are left out. */
export function reminderDates(cfg: BirthControlConfig | null, from: ISODate): ISODate[] {
  if (!cfg || !cfg.remind) return [];
  const out = new Set<ISODate>();
  for (const a of actions(cfg, from, 60)) {
    const d = addDays(a.date, -leadDays(a.kind));
    // A date inside the lead window still reminds on the first day.
    if (a.date >= from) out.add(d < from ? from : d);
  }
  return [...out].sort();
}
