// Small IndexedDB database "cycle-notify". It holds the reminder plan and the dates already shown.
// The service worker and the page both use it. It holds no cycle details, only dates and neutral text.

export type ISODate = string;
export interface PlanItem { date: ISODate; title: string; body: string }

const DB = "cycle-notify";

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("plan", { keyPath: "date" });
      r.result.createObjectStore("shown");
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
    const items = await req<PlanItem[]>(db.transaction("plan").objectStore("plan").getAll());
    return items.sort((a, b) => a.date.localeCompare(b.date));
  } finally { db.close(); }
}

/** Replaces the plan. Shown marks for dates older than keepFrom are dropped. */
export async function writePlan(items: PlanItem[], keepFrom: ISODate): Promise<void> {
  const db = await open();
  try {
    const tx = db.transaction(["plan", "shown"], "readwrite");
    tx.objectStore("plan").clear();
    for (const i of items) tx.objectStore("plan").put({ date: i.date, title: i.title, body: i.body });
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
