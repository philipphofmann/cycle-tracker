// Phone screenshots of the demo build. Usage: node scripts/shot.mjs <url-query> <out.png> [chromium|webkit]
import { chromium, webkit, devices } from "@playwright/test";
const [query = "demo", out = "shot.png", engine = "webkit"] = process.argv.slice(2);
const browser = await (engine === "chromium" ? chromium : webkit).launch();
const ctx = await browser.newContext({ ...devices["iPhone 15 Pro"], ...(engine === "chromium" ? { isMobile: true, hasTouch: true } : {}), colorScheme: "dark", viewport: { width: 393, height: 852 } }); // 852 = Home Screen app, no Safari bars
const page = await ctx.newPage();
const outside = [];
page.on("request", (r) => { if (!r.url().startsWith("http://localhost")) outside.push(r.url()); });
page.on("pageerror", (e) => console.log("pageerror", e.message));
page.on("console", (m) => { if (m.type() === "error") console.log("console", m.text()); });
await page.goto((process.env.BASE ?? "http://localhost:4173/") + "?" + query);
await page.waitForTimeout(1200);
await page.screenshot({ path: out, fullPage: !!process.env.FULL });
console.log("outside requests:", outside.length ? outside : "none");
await browser.close();
