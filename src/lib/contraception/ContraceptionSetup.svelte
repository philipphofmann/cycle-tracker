<!--
  Birth control setup for the You screen. No props. A fold with the method, the start date and the dates that follow.
  Reads and writes app.extra("contraception"). The pill has its own setup.
-->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import { isISODate, today } from "../core/dates";
  import Glass from "../ui/Glass.svelte";
  import { t, fmtDay } from "../i18n/index.svelte";
  import "../settings/form.css";
  import { EXTRA_KEY, METHODS, defaultCheck, defaultReplace, isIud, isLongTerm, parseConfig, type BirthControlConfig, type Method } from "./contraception";

  const saved = $derived(parseConfig(app.extra(EXTRA_KEY)));
  let editing = $state(false);
  let method = $state<Method>("ring");
  let start = $state(today());
  let continuous = $state(false);
  let remind = $state(true);
  // Null means the user did not edit the date. The field then shows the default.
  let replaceEdit = $state<string | null>(null);
  let checkEdit = $state<string | null>(null);
  let msg = $state<{ ok: boolean; text: string } | null>(null);
  let busy = $state(false);

  const replaceDefault = $derived(isISODate(start) ? defaultReplace(method, start) : null);
  const checkDefault = $derived(isISODate(start) ? defaultCheck({ method, start, replaceOn: replaceEdit && isISODate(replaceEdit) ? replaceEdit : null }, start) : null);
  const replaceShown = $derived(replaceEdit ?? replaceDefault ?? "");
  const checkShown = $derived(checkEdit ?? checkDefault ?? "");

  const fmt = (d: string) => fmtDay(d, { day: "numeric", month: "short", year: "numeric" });
  const label = (m: Method) => t(METHODS.find((x) => x.id === m)?.label ?? "");
  const startLabel = $derived(
    method === "ring" ? t("Day you put in your current ring")
    : method === "patch" ? t("Day you put on your current patch")
    : method === "injection" ? t("Day of your last injection")
    : t("Day of insertion"),
  );
  const status = $derived(saved ? label(saved.method) : t("Not set"));

  function open() {
    const c = saved;
    method = c?.method ?? "ring";
    start = c?.start ?? today();
    continuous = c?.continuous ?? false;
    remind = c?.remind ?? true;
    replaceEdit = c?.replaceOn ?? null;
    checkEdit = c?.checkOn ?? null;
    msg = null;
    editing = true;
  }

  async function save() {
    msg = null;
    if (!isISODate(start)) return void (msg = { ok: false, text: t("Pick the start date.") });
    const long = isLongTerm(method);
    if (long && replaceShown && !isISODate(replaceShown)) return void (msg = { ok: false, text: t("Pick a valid replace date.") });
    if (isIud(method) && checkShown && !isISODate(checkShown)) return void (msg = { ok: false, text: t("Pick a valid check-up date.") });
    busy = true;
    try {
      const next: BirthControlConfig = {
        method, start,
        continuous: method === "ring" && continuous,
        // Store a date only when it differs from the default, so a later change of the start date moves the default.
        replaceOn: long && replaceShown && replaceShown !== replaceDefault ? replaceShown : null,
        checkOn: isIud(method) && checkShown && checkShown !== checkDefault ? checkShown : null,
        remind,
      };
      await app.setExtra(EXTRA_KEY, next);
      editing = false;
      msg = { ok: true, text: t("Birth control saved.") };
    } catch { msg = { ok: false, text: t("The app could not save birth control.") }; }
    finally { busy = false; }
  }

  async function remove() {
    busy = true;
    try { await app.setExtra(EXTRA_KEY, null); editing = false; msg = { ok: true, text: t("Birth control removed.") }; }
    catch { msg = { ok: false, text: t("The app could not remove birth control.") }; }
    finally { busy = false; }
  }
</script>

<Glass pad="0">
  <details class="s-fold bc-fold" id="birth-control">
    <summary><span class="t">{t("Birth control")}</span><span class="st">{status}</span></summary>
    <div class="s-body bc-body">
      <p class="s-hint">{t("Track a method other than the pill. The app shows the next step on the Today screen. The app does not replace medical advice. The dates follow what you enter. Check the leaflet of your product.")}</p>
      {#if editing}
        <fieldset class="types">
          <legend class="s-label">{t("Method")}</legend>
          {#each METHODS as m (m.id)}
            <label class="opt" class:on={method === m.id}>
              <input type="radio" name="bc-method" value={m.id} bind:group={method} />
              <span class="n">{t(m.label)}</span>
              <span class="s-hint">{t(m.hint)}</span>
            </label>
          {/each}
        </fieldset>
        <div class="s-field">
          <label class="s-label" for="bc-start">{startLabel}</label>
          <input id="bc-start" class="s-input" type="date" bind:value={start} />
        </div>
        {#if method === "ring"}
          <label class="check"><input type="checkbox" bind:checked={continuous} /><span>{t("Use the ring continuously, with a new ring every 4 weeks")}</span></label>
        {/if}
        {#if isLongTerm(method)}
          <div class="s-field">
            <label class="s-label" for="bc-replace">{t("Replace date")}</label>
            <input id="bc-replace" class="s-input" type="date" value={replaceShown} oninput={(e) => (replaceEdit = e.currentTarget.value)} />
            <p class="s-hint">{t("The default depends on the product. Change it to match yours.")}</p>
          </div>
        {/if}
        {#if isIud(method)}
          <div class="s-field">
            <label class="s-label" for="bc-check">{t("Check-up date")}</label>
            <input id="bc-check" class="s-input" type="date" value={checkShown} oninput={(e) => (checkEdit = e.currentTarget.value)} />
            <p class="s-hint">{t("The default is each year on the day of insertion.")}</p>
          </div>
        {/if}
        <label class="check"><input type="checkbox" bind:checked={remind} /><span>{t("Add the next step to my reminders. The text stays neutral.")}</span></label>
        <div class="row">
          <button type="button" class="s-btn primary" disabled={busy} onclick={save}>{t("Save birth control")}</button>
          <button type="button" class="s-btn quiet" disabled={busy} onclick={() => (editing = false)}>{t("Cancel")}</button>
        </div>
      {:else if saved}
        <p class="s-hint">{t("{method}, since {start}.", { method: label(saved.method), start: fmt(saved.start) })}</p>
        <div class="row">
          <button type="button" class="s-btn" disabled={busy} onclick={open}>{t("Edit birth control")}</button>
          <button type="button" class="s-btn danger" disabled={busy} onclick={remove}>{t("Remove birth control")}</button>
        </div>
      {:else}
        <button type="button" class="s-btn block" onclick={open}>{t("Set up birth control")}</button>
      {/if}
      {#if msg}<p class={msg.ok ? "s-ok" : "s-err"} role="status">{msg.text}</p>{/if}
    </div>
  </details>
</Glass>

<style>
  .bc-body { gap: 14px; }
  .bc-fold { border-radius: var(--r-m); }
  .bc-fold > summary { border-radius: var(--r-m); }
  .bc-fold[open] > summary { border-radius: var(--r-m) var(--r-m) 0 0; }
  .types { border: 0; padding: 0; margin: 0; display: grid; gap: 8px; }
  .types legend { padding: 0; margin-bottom: 6px; }
  .opt {
    display: grid; grid-template-columns: 1fr; gap: 2px; min-height: 52px; padding: 10px 14px; cursor: pointer; position: relative;
    border-radius: var(--r-s); border: 1px solid rgba(var(--wh), 0.16); background: var(--field-3);
  }
  .opt.on { border-color: var(--focus); background: color-mix(in srgb, var(--focus) 10%, transparent); }
  .opt input { position: absolute; opacity: 0; inset: 0; margin: 0; cursor: pointer; }
  .opt:has(input:focus-visible) { outline: 2px solid var(--focus); outline-offset: 2px; }
  .n { font-weight: 620; }
  .check { display: flex; align-items: flex-start; gap: 12px; min-height: 44px; font-size: 15px; cursor: pointer; }
  .check input { flex: none; width: 22px; height: 22px; margin: 0; accent-color: var(--focus); }
  .row { display: flex; gap: 8px; flex-wrap: wrap; }
</style>
