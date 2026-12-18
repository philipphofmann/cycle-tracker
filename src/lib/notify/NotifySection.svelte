<!--
  Reminder notifications for the You screen. No props.
  Uses the service worker periodic sync (Android Chrome, installed app). It reads the plan from IndexedDB.
-->
<script lang="ts">
  import Glass from "../ui/Glass.svelte";
  import { t } from "../i18n/index.svelte";
  import { DEFAULT_TITLE, DEFAULT_BODY } from "./plan";
  import CustomReminders from "./CustomReminders.svelte";
  import "../settings/form.css";

  type Perm = NotificationPermission | "unsupported";

  let perm = $state<Perm>(typeof Notification === "undefined" ? "unsupported" : Notification.permission);
  let registered = $state(false);
  let hasPeriodic = $state(false);
  let msg = $state<{ ok: boolean; text: string } | null>(null);
  let busy = $state(false);

  async function reg(): Promise<ServiceWorkerRegistration | null> {
    if (!("serviceWorker" in navigator)) return null;
    return (await navigator.serviceWorker.getRegistration()) ?? null;
  }

  async function refresh() {
    const r = await reg();
    const ps = (r as (ServiceWorkerRegistration & { periodicSync?: { getTags(): Promise<string[]> } }) | null)?.periodicSync;
    hasPeriodic = !!ps;
    registered = ps ? (await ps.getTags()).includes("reminders") : false;
  }

  $effect(() => { void refresh(); });

  async function enable() {
    msg = null;
    busy = true;
    try {
      if (typeof Notification === "undefined") return void (msg = { ok: false, text: t("This browser has no notifications.") });
      perm = await Notification.requestPermission();
      if (perm !== "granted") return void (msg = { ok: false, text: t("Permission was not granted. You can allow notifications in the browser site settings.") });
      const r = await reg();
      const ps = (r as (ServiceWorkerRegistration & { periodicSync?: { register(tag: string, o: { minInterval: number }): Promise<void> } }) | null)?.periodicSync;
      if (!ps) return void (msg = { ok: false, text: t("Permission granted. This browser has no periodic sync, so the app cannot remind you in the background.") });
      await ps.register("reminders", { minInterval: 12 * 60 * 60 * 1000 });
      await refresh();
      msg = { ok: true, text: registered ? t("Reminders are on. Chrome checks about once a day.") : t("Chrome did not register the check. Install the app to the Home Screen and try again.") };
    } catch {
      msg = { ok: false, text: t("The browser refused. Install the app to the Home Screen and try again.") };
    } finally { busy = false; }
  }

  async function disable() {
    msg = null;
    const r = await reg();
    const ps = (r as (ServiceWorkerRegistration & { periodicSync?: { unregister(tag: string): Promise<void> } }) | null)?.periodicSync;
    try { await ps?.unregister("reminders"); } catch { /* nothing to remove */ }
    await refresh();
    msg = { ok: true, text: t("Reminders are off.") };
  }

  async function test() {
    msg = null;
    const r = await reg();
    if (!r || perm !== "granted") return void (msg = { ok: false, text: t("Allow notifications first.") });
    try {
      await r.showNotification(t(DEFAULT_TITLE), { body: t(DEFAULT_BODY), tag: "test", icon: "icons/icon-192.png" });
      msg = { ok: true, text: t("Test notification sent.") };
    } catch { msg = { ok: false, text: t("The browser could not show a notification.") }; }
  }

  const status = $derived(
    perm === "unsupported" ? t("Notifications are not supported here.")
    : perm === "denied" ? t("Notifications are blocked.")
    : perm === "default" ? t("Notifications are off.")
    : !hasPeriodic ? t("Allowed, but background checks are not available.")
    : registered ? t("Reminders are on.") : t("Allowed, background checks are off."),
  );
</script>

<Glass pad="0">
  <details class="s-fold ns-fold">
    <summary><span class="t">{t("Reminders")}</span><span class="st">{status}</span></summary>
  <div class="ns s-body">
    <p class="s-hint">{t("The app can show a notification a few days before your next period. Android Chrome checks about once a day when the app is installed. The time is not exact. Notifications never name your cycle.")}</p>
    <p class="s-hint">{t("iPhone does not support this. Use calendar reminders instead.")}</p>
    {#if !hasPeriodic}
      <p class="s-hint">{t("This browser has no periodic sync. The app cannot remind you in the background here.")}</p>
    {/if}
    <p class="ns-status" aria-live="polite">{status}</p>
    <div class="ns-row">
      {#if registered}
        <button class="s-btn" onclick={disable}>{t("Turn off reminders")}</button>
      {:else}
        <button class="s-btn primary" onclick={enable} disabled={busy || perm === "unsupported" || perm === "denied"}>{t("Turn on reminders")}</button>
      {/if}
      <button class="s-btn" onclick={test} disabled={perm !== "granted"}>{t("Send test notification")}</button>
    </div>
    {#if msg}<p class={msg.ok ? "s-ok" : "s-err"} role="status">{msg.text}</p>{/if}
    <CustomReminders />
  </div>
  </details>
</Glass>

<style>
  .ns { gap: 12px; }
  .ns-fold { border-radius: var(--r-m); }
  .ns-fold > summary { border-radius: var(--r-m); }
  .ns-fold[open] > summary { border-radius: var(--r-m) var(--r-m) 0 0; }
  .ns-status { margin: 0; font-size: 15px; font-weight: 600; color: var(--text); }
  .ns-row { display: flex; flex-wrap: wrap; gap: 10px; }
</style>
