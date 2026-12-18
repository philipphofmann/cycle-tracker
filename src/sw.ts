/// <reference lib="webworker" />
// Service worker. It precaches the app, serves it offline and shows local reminders.
// It talks only to this origin. The reminder plan comes from IndexedDB "cycle-notify".
import { dueItems, localTime } from "./lib/notify/plan";
import { itemKey, markShown, readPlan, readShown } from "./lib/notify/db";
import { today } from "./lib/core/dates";

declare const self: ServiceWorkerGlobalScope & { __WB_MANIFEST: { url: string; revision: string | null }[] };

const CACHE = "cycle-precache-v1";
const manifest = self.__WB_MANIFEST;
const urls = manifest.map((m) => new URL(m.url, self.registration.scope).href);
const keyOf = (m: { url: string; revision: string | null }) =>
  new URL(m.url, self.registration.scope).href + (m.revision ? "?__rev=" + m.revision : "");
const CACHE_NAME = CACHE + "-" + hash(manifest.map(keyOf).join("|"));
const INDEX = new URL("index.html", self.registration.scope).href;

// Precache. Each entry is stored under its URL. Old caches go away on activate.
self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(manifest.map(async (m, i) => {
      const res = await fetch(new Request(urls[i], { cache: "reload" }));
      if (!res.ok) throw new Error("precache failed " + urls[i]);
      // Chrome refuses a redirected response for a page load. Cloudflare redirects index.html to "/",
      // so store a fresh copy without the redirect flag.
      await cache.put(urls[i], res.redirected ? new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers }) : res);
    }));
    // With no app window open, nothing can show the update button. Take over at once.
    // This also repairs a worker that cached a redirected page and so could not open the app.
    if ((await self.clients.matchAll({ type: "window" })).length === 0) await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
        for (const k of await caches.keys()) if (k.startsWith("cycle-precache-") && k !== CACHE_NAME) await caches.delete(k);
    await self.clients.claim();
  })());
});

// registerType "prompt": the page asks the worker to take over.
self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "SKIP_WAITING") void self.skipWaiting();
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const key = url.origin + url.pathname;
    const hit = await cache.match(key);
    if (hit) return hit;
    if (req.mode === "navigate") {
      const fallback = await cache.match(INDEX);
      if (fallback) return fallback;
    }
    return fetch(req);
  })());
});

function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(36);
}

// Reminders. Chrome on Android fires periodicsync about once a day for an installed app.
async function showDue(): Promise<void> {
  const [plan, shown] = await Promise.all([readPlan(), readShown()]);
  for (const item of dueItems(plan, shown, today(), localTime())) {
    await self.registration.showNotification(item.title, {
      body: item.body,
      tag: "reminder-" + itemKey(item),
      icon: "icons/icon-192.png",
      badge: "icons/icon-192.png",
    });
    await markShown(itemKey(item));
  }
}

self.addEventListener("periodicsync", (e) => {
  if ((e as Event & { tag?: string }).tag === "reminders") (e as ExtendableEvent).waitUntil(showDue());
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const open = all.find((c) => c.url.startsWith(self.registration.scope)) ?? all[0];
    if (open) { await open.focus(); return; }
    await self.clients.openWindow(self.registration.scope);
  })());
});
