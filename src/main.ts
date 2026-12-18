import "@fontsource-variable/geist";
import "./app.css";
import { mount } from "svelte";
import { registerSW } from "virtual:pwa-register";
import App from "./App.svelte";
import { app } from "./lib/state/app.svelte";
import { applyBg, storedBg } from "./lib/ui/background";
import { startBgSync } from "./lib/ui/background.svelte";
import { applyTheme, storedTheme } from "./lib/ui/theme";
import { startThemeSync } from "./lib/ui/theme.svelte";

// public/theme-init.js already set data-theme and data-bg before first paint. Apply them again here
// so the theme-color meta and the saved choice stay in step with the app code.
applyBg(storedBg());
applyTheme(storedTheme());
startBgSync();
startThemeSync();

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
