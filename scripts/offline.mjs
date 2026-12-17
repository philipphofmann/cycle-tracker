// Loads the app, goes offline, reloads. Prints whether the app still renders and every request to another host.
import { chromium } from "@playwright/test";
const browser = await chromium.launch();
const ctx = await browser.newContext();
const page = await ctx.newPage();
const outside = [];
page.on("request", (r) => { if (!r.url().startsWith(process.env.BASE ?? "http://localhost:4173")) outside.push(r.url()); });
await page.goto((process.env.BASE ?? "http://localhost:4173/") + "?demo");
await page.evaluate(() => navigator.serviceWorker.ready);
await page.waitForTimeout(1500);
await ctx.setOffline(true);
await page.reload();
await page.waitForTimeout(1500);
const ok = await page.getByText("day of cycle").isVisible().catch(() => false);
console.log(JSON.stringify({ offlineRenders: ok, outside }));
await browser.close();
