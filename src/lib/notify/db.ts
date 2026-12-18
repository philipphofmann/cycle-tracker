// Small IndexedDB database "cycle-notify". It holds the reminder plan and the dates already shown.
// The service worker and the page both use it. It holds no cycle details. Period and birth control items use neutral text. Custom reminders use the title the user wrote.

export type ISODate = string;
/**
 * One notification. Items from custom reminders also have an id and a time "HH:MM".
 * Birth control and period items have neither. They are due all day.
 */
export interface PlanItem { date: ISODate; title: string; body: string; id?: string; time?: string }

/** The key of an item in the plan and in the shown marks. One item per date, or per date and reminder. */
export function itemKey(i: { date: ISODate; id?: string }): string { return i.id ? i.date + "#" + i.id : i.date; }

const DB = "cycle-notify";

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 2);
    r.onupgradeneeded = () => {
      // Version 2 keys the plan by "key" so one date can hold several items. The page rewrites the plan on start.
      if (r.result.objectStoreNames.contains("plan")) r.result.deleteObjectStore("plan");
      r.result.createObjectStore("plan", { keyPath: "key" });
      if (!r.result.objectStoreNames.contains("shown")) r.result.createObjectStore("shown");
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

function done(tx: IDBTransaction): Promise<void> {
  return new Promise((res, rej) => {
    tx.oncomplete = () => res();
    tx.onerror = tx.onabort = () => rej(tx.error);
  });
}

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); });
}

export async function readPlan(): Promise<PlanItem[]> {
  const db = await open();
  try {
    const items = await req<(PlanItem & { key?: string })[]>(db.transaction("plan").objectStore("plan").getAll());
    return items
      .map(({ key: _k, ...i }) => i)
      .sort((a, b) => a.date.localeCompare(b.date) || (a.time ?? "").localeCompare(b.time ?? ""));
  } finally { db.close(); }
}

/** Replaces the plan. Shown marks for dates older than keepFrom are dropped. */
export async function writePlan(items: PlanItem[], keepFrom: ISODate): Promise<void> {
  const db = await open();
  try {
    const tx = db.transaction(["plan", "shown"], "readwrite");
    tx.objectStore("plan").clear();
    for (const i of items) tx.objectStore("plan").put({ key: itemKey(i), ...i });
    const shown = tx.objectStore("shown");
    const keys = await req(shown.getAllKeys());
    for (const k of keys) if (String(k) < keepFrom) shown.delete(k);
    await done(tx);
  } finally { db.close(); }
}

export async function readShown(): Promise<Set<ISODate>> {
  const db = await open();
  try {
    return new Set((await req(db.transaction("shown").objectStore("shown").getAllKeys())).map(String));
  } finally { db.close(); }
}

export async function markShown(date: ISODate): Promise<void> {
  const db = await open();
  try {
    const tx = db.transaction("shown", "readwrite");
    tx.objectStore("shown").put(true, date);
    await done(tx);
  } finally { db.close(); }
}

export async function clearAll(): Promise<void> {
  const db = await open();
  try {
    const tx = db.transaction(["plan", "shown"], "readwrite");
    tx.objectStore("plan").clear();
    tx.objectStore("shown").clear();
    await done(tx);
  } finally { db.close(); }
}
