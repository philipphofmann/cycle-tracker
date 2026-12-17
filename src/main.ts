import "@fontsource-variable/geist";
import "./app.css";
import { mount } from "svelte";
import { registerSW } from "virtual:pwa-register";
import App from "./App.svelte";
import { app } from "./lib/state/app.svelte";

// Test switch for slow phones. ?fx=off turns off blur, shadows and grain, so a tester can compare scrolling.
const fx = new URLSearchParams(location.search).get("fx");
if (fx) document.documentElement.dataset.fx = fx;

mount(App, { target: document.getElementById("app")! });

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
