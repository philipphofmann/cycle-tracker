// Full-page screenshots of both looks at 390 and 1280 px, then a contact sheet and a request check.
// Run from the app folder so Playwright resolves from its node_modules.
import { chromium } from "@playwright/test";
const out = process.argv[2];
const base = "http://127.0.0.1:4322/";
const browser = await chromium.launch();
const outside = new Set();
for (const look of ["a", "b"]) {
  for (const w of [390, 1280]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
    const page = await ctx.newPage();
    page.on("request", (r) => { if (!r.url().startsWith(base) && !r.url().startsWith("data:")) outside.add(r.url()); });
    page.on("pageerror", (e) => console.log("pageerror", e.message));
    await page.goto(base + "?look=" + look);
    await page.waitForTimeout(600);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < h; y += 400) { await page.evaluate((y) => scrollTo(0, y), y); await page.waitForTimeout(120); }
    await page.waitForTimeout(1200);
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(300);
    await page.screenshot({ path: out + "/look-" + look + "-" + w + ".png", fullPage: true });
    await ctx.close();
  }
}
await browser.close();
console.log("outside requests:", outside.size ? [...outside] : "none");
