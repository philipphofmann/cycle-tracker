import "@fontsource-variable/geist";
import "./app.css";
import { mount } from "svelte";
import { registerSW } from "virtual:pwa-register";
import App from "./App.svelte";
import { app } from "./lib/state/app.svelte";

// Test switch for slow phones. ?fx=off turns off blur, shadows and grain, so a tester can compare scrolling.
const fx = new URLSearchParams(location.search).get("fx");
if (fx) document.documentElement.dataset.fx = fx;

// Test page. The short address ?t lists the scroll test links, so a tester types less on the phone.
if (location.search === "?t") showTestLinks();
else mount(App, { target: document.getElementById("app")! });

function showTestLinks(): void {
  const links: [string, string][] = [
    ["You page, unchanged", "?demo&view=settings"],
    ["You without privacy and backup", "?demo&view=settings&cut=privacy"],
    ["You without cycle settings", "?demo&view=settings&cut=cycle"],
    ["You without tracking and reminders", "?demo&view=settings&cut=tracking,reminders"],
    ["Calendar for comparison", "?demo&view=calendar"],
    ["Insights demo", "?demo&view=insights"],
  ];
  const root = document.getElementById("app")!;
  Object.assign(root.style, { padding: "calc(env(safe-area-inset-top) + 32px) 20px 40px", display: "grid", gap: "12px", maxWidth: "520px", margin: "0 auto" });
  const h = document.createElement("h1");
  h.textContent = "Test links";
  Object.assign(h.style, { margin: "0 0 8px", fontSize: "28px", fontWeight: "600" });
  root.append(h);
  links.forEach(([label, q], i) => {
    const a = document.createElement("a");
    a.href = location.pathname + q;
    a.textContent = i + 1 + ". " + label;
    Object.assign(a.style, { display: "block", padding: "16px 18px", borderRadius: "18px", background: "rgba(255,255,255,0.1)", border: "1px solid rgba(255,255,255,0.18)", color: "inherit", textDecoration: "none", fontWeight: "600" });
    root.append(a);
  });
}

// The service worker caches the app files so it opens offline. It talks only to this origin.
// With registerType "prompt" a new version waits. The app shows an update button for it.
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    app.updateReady = async () => {
      await updateSW(true);
      // updateSW reloads once the new version takes control. Reload anyway if that event does not come.
      setTimeout(() => location.reload(), 2000);
    };
  },
});
