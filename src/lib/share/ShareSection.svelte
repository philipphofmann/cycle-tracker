<script lang="ts">
  import { app } from "../state/app.svelte";
  import { APP_NAME } from "../brand";
  import { saveFile } from "../io/files";
  import Glass from "../ui/Glass.svelte";
  import { t } from "../i18n/index.svelte";
  import Stepper from "../settings/Stepper.svelte";
  import { CUSTOM_KEY, parseReminders } from "../notify/custom";
  import { buildICS, normalizeOptions, DEFAULT_TITLE, type CalendarOptions } from "./ics";
  import { renderShareCard } from "./ShareCard";
  import { sharePng } from "./sharePng";
  import "../settings/form.css";

  const slug = APP_NAME.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  let opts = $state<CalendarOptions>(normalizeOptions(app.extra<Partial<CalendarOptions>>("calendarExport")));
  let msg = $state<{ ok: boolean; text: string } | null>(null);
  let busy = $state(false);

  async function persist() {
    await app.setExtra("calendarExport", $state.snapshot(opts));
  }

  async function exportCalendar() {
    msg = null;
    busy = true;
    try {
      const o = normalizeOptions($state.snapshot(opts));
      opts = o;
      await persist();
      const preds = app.predictions;
      const custom = parseReminders(app.extra(CUSTOM_KEY));
      if (preds.length === 0 && custom.length === 0) return void (msg = { ok: false, text: t("Log a period first. Then the app can predict the next ones.") });
      const r = await saveFile(`${slug}-reminders.ics`, buildICS(preds, o, new Date(), custom.length ? { list: custom, from: app.today } : null), "text/calendar");
      if (r !== "cancelled") msg = { ok: true, text: r === "shared" ? t("Reminders shared.") : t("Reminders saved. Open the file to add them to your calendar.") };
    } catch { msg = { ok: false, text: t("The app could not create the reminders.") }; }
    finally { busy = false; }
  }

  async function shareToday() {
    msg = null;
    busy = true;
    try {
      const blob = await renderShareCard(app.todayInfo);
      const r = await sharePng(`${slug}-today.png`, blob);
      if (r !== "cancelled") msg = { ok: true, text: r === "shared" ? t("Card shared.") : t("Card saved.") };
    } catch { msg = { ok: false, text: t("The app could not create the card.") }; }
    finally { busy = false; }
  }
</script>

<div class="share">
<Glass>
  <h2 class="h">{t("Calendar reminders")}</h2>
  <p class="s-hint">{t("Your calendar app shows the reminders. A new export replaces the old one after you import it.")}</p>

  <div class="rows">
    <Stepper label={t("Periods to add")} value={opts.count} min={1} max={12} onchange={(v) => { opts.count = v; persist(); }} />
    <Stepper label={t("Days before")} value={opts.leadDays} min={0} max={14} unit={t("days")} onchange={(v) => { opts.leadDays = v; persist(); }} />
    <label class="s-field">
      <span class="s-label">{t("Alarm time")}</span>
      <input class="s-input" type="time" bind:value={opts.alarmTime} onchange={persist} />
    </label>
    <label class="s-field">
      <span class="s-label">{t("Event title")}</span>
      <input class="s-input" type="text" maxlength="60" placeholder={t(DEFAULT_TITLE)} bind:value={opts.title} onchange={persist} />
    </label>
    <label class="check">
      <input type="checkbox" bind:checked={opts.fertile} onchange={persist} />
      <span>{t("Add fertile windows")}</span>
    </label>
  </div>

  <button class="s-btn primary block" disabled={busy} onclick={exportCalendar}>{t("Add reminders to calendar")}</button>
</Glass>

<Glass>
  <h2 class="h">{t("Share with a partner")}</h2>
  <p class="s-hint">{t("The card shows today's phase, the cycle day and the days until the next period. It holds no other data.")}</p>
  <button class="s-btn block" disabled={busy} onclick={shareToday}>{t("Share today's phase")}</button>
</Glass>
</div>

{#if msg}<p class={msg.ok ? "s-ok" : "s-err"} role="status">{msg.text}</p>{/if}

<style>
  .h { margin: 0 0 6px; font-size: 18px; font-weight: 650; }
  .rows { display: grid; gap: 14px; margin: 16px 0; }
  .check { display: flex; align-items: center; gap: 12px; min-height: 44px; cursor: pointer; }
  .check input { width: 22px; height: 22px; accent-color: var(--bloom); }
  .share { display: grid; gap: 14px; }
  p + .s-btn { margin-top: 14px; }
</style>
