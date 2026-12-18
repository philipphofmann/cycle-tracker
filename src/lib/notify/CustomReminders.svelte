<!--
  Custom reminders inside the Reminders area. No props.
  Reads and writes app.extra("customReminders"). The notification plan picks them up from there.
-->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import { APP_NAME } from "../brand";
  import { saveFile } from "../io/files";
  import { t, fmtDay } from "../i18n/index.svelte";
  import { addDays } from "../core/dates";
  import { buildCustomICS } from "../share/ics";
  import { ALL_DAYS, CUSTOM_KEY, MAX_REMINDERS, MAX_TITLE, cleanTitle, isDaily, isTime, newId, parseReminders, remove, upsert, type CustomReminder } from "./custom";
  import "../settings/form.css";

  const list = $derived(parseReminders(app.extra(CUSTOM_KEY)));
  const supported = typeof Notification !== "undefined";
  // 2026-12-14 is a Monday. Index 0 is Monday.
  const dayName = (d: number, width: "short" | "long") => fmtDay(addDays("2026-12-14", d), { weekday: width });
  const slug = APP_NAME.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  let editing = $state<CustomReminder | null>(null);
  let isNew = $state(false);
  let msg = $state<{ ok: boolean; text: string } | null>(null);
  let busy = $state(false);

  function add() {
    msg = null;
    isNew = true;
    editing = { id: newId(list), title: "", time: "09:00", days: [...ALL_DAYS], on: true };
  }
  function edit(r: CustomReminder) { msg = null; isNew = false; editing = { ...r, days: [...r.days] }; }
  function toggleDay(d: number) {
    if (!editing) return;
    const has = editing.days.includes(d);
    // At least one day stays on.
    if (has && editing.days.length === 1) return;
    editing.days = has ? editing.days.filter((x) => x !== d) : [...editing.days, d].sort((a, b) => a - b);
  }

  async function persist(next: CustomReminder[], ok: string) {
    busy = true;
    try { await app.setExtra(CUSTOM_KEY, next.length ? next : null); msg = { ok: true, text: ok }; return true; }
    catch { msg = { ok: false, text: t("The app could not save the reminders.") }; return false; }
    finally { busy = false; }
  }

  async function save() {
    if (!editing) return;
    const title = cleanTitle(editing.title);
    if (!title) return void (msg = { ok: false, text: t("Enter a title for the reminder.") });
    if (!isTime(editing.time)) return void (msg = { ok: false, text: t("Pick a time for the reminder.") });
    if (isNew && list.length >= MAX_REMINDERS) return void (msg = { ok: false, text: t("You can keep up to {n} reminders.", { n: MAX_REMINDERS }) });
    const next = upsert(list, { ...$state.snapshot(editing), title });
    if (await persist(next, t("Reminder saved."))) editing = null;
  }

  const toggle = (r: CustomReminder) => persist(upsert(list, { ...r, on: !r.on }), r.on ? t("Reminder paused.") : t("Reminder on."));
  async function del(r: CustomReminder) {
    if (await persist(remove(list, r.id), t("Reminder deleted."))) { if (editing?.id === r.id) editing = null; }
  }

  function when(r: CustomReminder): string {
    const days = isDaily(r) ? t("Every day") : r.days.map((d) => dayName(d, "short")).join(", ");
    return `${r.time}, ${days}`;
  }

  async function exportCalendar() {
    msg = null;
    busy = true;
    try {
      const res = await saveFile(`${slug}-custom-reminders.ics`, buildCustomICS(list, app.today), "text/calendar");
      if (res !== "cancelled") msg = { ok: true, text: res === "shared" ? t("Reminders shared.") : t("Reminders saved. Open the file to add them to your calendar.") };
    } catch { msg = { ok: false, text: t("The app could not create the reminders.") }; }
    finally { busy = false; }
  }
</script>

<div class="cr">
  <h3 class="cr-h">{t("Custom reminders")}</h3>
  <p class="s-hint">{t("Add your own reminders, for example to drink water or take iron. Your calendar is the best way to get them on time, because Chrome checks for app notifications only about once a day.")}</p>
  {#if !supported}
    <p class="s-hint cr-warn">{t("This browser cannot show notifications. Add your reminders to your calendar instead.")}</p>
  {/if}

  {#if list.length}
    <ul class="cr-list">
      {#each list as r (r.id)}
        <li class="cr-item" class:off={!r.on}>
          <div class="cr-text">
            <span class="cr-title">{r.title}</span>
            <span class="cr-when">{when(r)}</span>
          </div>
          <div class="cr-acts">
          <button type="button" class="s-btn quiet cr-b" onclick={() => toggle(r)} disabled={busy} aria-label={r.on ? t("Pause {title}", { title: r.title }) : t("Turn on {title}", { title: r.title })}>{r.on ? t("Pause") : t("Resume")}</button>
          <button type="button" class="s-btn quiet cr-b" onclick={() => edit(r)} aria-label={t("Edit {title}", { title: r.title })}>{t("Edit")}</button>
          </div>
        </li>
      {/each}
    </ul>
  {/if}

  {#if editing}
    <div class="cr-form">
      <label class="s-field">
        <span class="s-label">{t("Title")}</span>
        <input class="s-input" type="text" maxlength={MAX_TITLE} placeholder={t("Drink water")} bind:value={editing.title} />
      </label>
      <p class="s-hint">{t("The title shows on your lock screen. Pick a neutral wording if others can see your phone.")}</p>
      <label class="s-field">
        <span class="s-label">{t("Time")}</span>
        <input class="s-input" type="time" bind:value={editing.time} />
      </label>
      <div class="s-field" role="group" aria-label={t("Days")}>
        <span class="s-label">{t("Days")}</span>
        <div class="cr-days">
          {#each ALL_DAYS as d (d)}
            <button type="button" class="cr-day" aria-pressed={editing.days.includes(d)} aria-label={dayName(d, "long")} onclick={() => toggleDay(d)}>{dayName(d, "short")}</button>
          {/each}
        </div>
      </div>
      <div class="cr-row">
        <button type="button" class="s-btn primary" onclick={save} disabled={busy}>{t("Save reminder")}</button>
        <button type="button" class="s-btn" onclick={() => { editing = null; msg = null; }}>{t("Cancel")}</button>
        {#if !isNew}<button type="button" class="s-btn danger" onclick={() => del(editing!)} disabled={busy}>{t("Delete reminder")}</button>{/if}
      </div>
    </div>
  {:else}
    <div class="cr-row">
      <button type="button" class="s-btn" onclick={add} disabled={list.length >= MAX_REMINDERS}>{t("Add reminder")}</button>
      {#if list.length}
        <button type="button" class="s-btn primary" onclick={exportCalendar} disabled={busy}>{t("Add to calendar")}</button>
      {/if}
    </div>
  {/if}
  {#if msg}<p class={msg.ok ? "s-ok" : "s-err"} role="status">{msg.text}</p>{/if}
</div>

<style>
  .cr { display: grid; gap: 12px; padding-top: 14px; border-top: 1px solid rgba(255, 255, 255, 0.1); }
  .cr-h { margin: 0; font-size: 16px; font-weight: 650; }
  .cr-warn { color: var(--apricot); font-weight: 560; }
  .cr-list { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  .cr-item { display: flex; flex-wrap: wrap; align-items: center; gap: 0 4px; padding: 10px 6px 6px 14px; border-radius: var(--r-s); background: rgba(10, 4, 18, 0.3); border: 1px solid rgba(255, 255, 255, 0.1); }
  .cr-item.off .cr-text { opacity: 0.55; }
  .cr-text { display: grid; min-width: 0; flex: 1 1 100%; }
  .cr-acts { display: flex; margin-left: auto; }
  .cr-title { font-weight: 600; overflow-wrap: anywhere; }
  .cr-when { font-size: 14px; color: var(--text-2); }
  .cr-b { min-height: 44px; padding: 8px 12px; font-size: 15px; }
  .cr-form { display: grid; gap: 12px; }
  .cr-row { display: flex; flex-wrap: wrap; gap: 10px; }
  .cr-days { display: flex; gap: 6px; }
  .cr-day {
    flex: 1; min-width: 0; min-height: 44px; border-radius: var(--r-s); cursor: pointer; font: inherit; font-size: 14px; font-weight: 600;
    background: var(--glass-fill); border: 1px solid var(--glass-edge); color: var(--text-2);
  }
  .cr-day[aria-pressed="true"] { background: var(--iris); border-color: transparent; color: var(--ink); }
  .cr-day:focus-visible { outline: 2px solid var(--pearl); outline-offset: 2px; }
  @media (prefers-reduced-motion: no-preference) { .cr-day { transition: background 0.2s; } }
</style>
