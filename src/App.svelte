<script lang="ts">
  import { onMount } from "svelte";
  import { app } from "./lib/state/app.svelte";
  import { DB_NAME, DEMO, demoEntries } from "./lib/demo";
  import { addDays } from "./lib/core/dates";
  import Aurora from "./lib/ui/Aurora.svelte";
  import TabBar, { type Tab } from "./lib/ui/TabBar.svelte";
  import Today from "./lib/views/Today.svelte";
  import Calendar from "./lib/views/Calendar.svelte";
  import Insights from "./lib/views/Insights.svelte";
  import Settings from "./lib/views/Settings.svelte";
  import Welcome from "./lib/views/Welcome.svelte";
  import Unlock from "./lib/views/Unlock.svelte";
  import LogSheet from "./lib/views/LogSheet.svelte";
  import { PHASE_COLOR } from "./lib/ui/phase";
  import { clearPlan, syncPlan } from "./lib/notify/plan";
  import { t, i18n } from "./lib/i18n/index.svelte";

  const q = new URLSearchParams(location.search);
  const testHost = location.hostname.startsWith("test.");
  app.tab = (q.get("view") as Tab) ?? "today";

  onMount(async () => {
    await app.init(DB_NAME, DEMO ? demoEntries : undefined);
    if (q.has("log")) app.editing = app.today;
    // Demo flags for design checks: ?demo&mode=conceive&pill
    if (DEMO && app.status === "unlocked") {
      const mode = q.get("mode");
      if (mode) await app.updateSettings({ mode: mode as typeof app.settings.mode });
      const th = q.get("theme");
      if (th) await app.setExtra("theme", th);
      const bgq = q.get("bg");
      if (bgq) await app.setExtra("bg", bgq);
      const ring = q.get("ring");
      if (ring) await app.setExtra("ringStyle", ring);
      if (q.has("pill")) await app.setExtra("pill", { enabled: true, type: "21+7", start: addDays(app.today, -9), time: "08:00" });
      if (mode === "pregnancy") await app.setExtra("pregnancy", { lmp: addDays(app.today, -95) });
    }
    // Refresh "today" when the app comes back after midnight.
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "visible") app.today = new Date().toLocaleDateString("sv-SE");
    });
  });

  // Keep the notification plan in step with the predictions. It holds only dates and neutral text.
  $effect(() => {
    if (app.status === "unlocked") {
      app.predictions;
      app.settings.reminderLeadDays;
      syncPlan(app).catch(() => {});
    } else if (app.status === "new") {
      clearPlan().catch(() => {});
    }
  });

  $effect(() => {
    document.documentElement.lang = i18n.lang;
  });

  $effect(() => {
    document.documentElement.style.setProperty("--phase", PHASE_COLOR[app.todayInfo.phase]);
  });
</script>

<Aurora />

{#if app.updateReady}
  <div class="update" role="status">
    <span>{t("A new version is ready.")}</span>
    <button onclick={() => app.updateReady?.()}>{t("Update now")}</button>
  </div>
{/if}

{#if testHost}
  <!-- The github.io address shares its origin with other sites. Real data starts on the own domain. -->
  <div class="test-badge" role="note">{t("Test version. Real data goes in app.ovavis.com.")}</div>
{/if}

{#if app.status === "loading"}
  <!-- Opening the database takes a few milliseconds. -->
{:else if app.status === "new"}
  <Welcome />
{:else if app.status === "locked"}
  <Unlock />
{:else}
  <main class:test={testHost}>
    {#if app.tab === "today"}<Today />
    {:else if app.tab === "calendar"}<Calendar />
    {:else if app.tab === "insights"}<Insights />
    {:else}<Settings />{/if}
  </main>
  <TabBar bind:tab={app.tab} />
  {#if app.editing}<LogSheet date={app.editing} onclose={() => (app.editing = null)} />{/if}
{/if}

<style>
  .update {
    position: fixed; z-index: 60; left: 50%; transform: translateX(-50%);
    bottom: calc(var(--safe-bottom) + 108px); display: flex; align-items: center; gap: 12px;
    padding: 6px 6px 6px 16px; border-radius: 999px; white-space: nowrap;
    background: var(--glass-fill-strong); border: 1px solid var(--glass-edge);
    -webkit-backdrop-filter: blur(var(--blur)); backdrop-filter: blur(var(--blur));
    font-size: 14px; color: var(--text);
  }
  .update button {
    min-height: 44px; padding: 0 16px; border: 0; border-radius: 999px; cursor: pointer;
    background: var(--bloom); color: var(--on-fill); font-weight: 600; font-size: 14px;
  }
  .test-badge {
    position: fixed; z-index: 50; left: 50%; transform: translateX(-50%);
    top: calc(var(--safe-top) + 4px); padding: 4px 12px; border-radius: 999px;
    background: color-mix(in oklab, var(--apricot) 22%, var(--ink)); border: 1px solid color-mix(in oklab, var(--apricot) 50%, transparent);
    color: var(--apricot-t); font-size: 11.5px; font-weight: 600; white-space: nowrap; pointer-events: none;
  }
  main {
    min-height: 100dvh;
    max-width: 560px;
    margin: 0 auto;
    padding: calc(var(--safe-top) + 20px) 18px calc(var(--safe-bottom) + 120px);
  }
  main.test { padding-top: calc(var(--safe-top) + 44px); }
</style>
