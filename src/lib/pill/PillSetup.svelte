<!--
  Setup for the pill tracker on the You screen. No props.
  Reads and writes app.extra("pill"). Turning it off keeps the setup and hides the card.
-->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import { isISODate, today } from "../core/dates";
  import Glass from "../ui/Glass.svelte";
  import "../settings/form.css";
  import { PACK_TYPES, isTime, parseConfig, type PackType, type PillConfig } from "./pill";

  const saved = $derived(parseConfig(app.extra("pill")));
  let editing = $state(false);
  let type = $state<PackType>("21+7");
  let start = $state(today());
  let time = $state("21:00");
  let msg = $state<{ ok: boolean; text: string } | null>(null);
  let busy = $state(false);

  function open() {
    const c = saved;
    type = c?.type ?? "21+7";
    start = c?.start ?? today();
    time = c?.time ?? "21:00";
    msg = null;
    editing = true;
  }

  async function save() {
    msg = null;
    if (!isISODate(start)) return void (msg = { ok: false, text: "Pick the first day of your first pack." });
    if (!isTime(time)) return void (msg = { ok: false, text: "Pick the time you usually take your pill." });
    busy = true;
    try {
      const next: PillConfig = { enabled: true, type, start, time };
      await app.setExtra("pill", next);
      editing = false;
      msg = { ok: true, text: "Pill tracker saved." };
    } catch { msg = { ok: false, text: "The app could not save the pill tracker." }; }
    finally { busy = false; }
  }

  async function toggle(enabled: boolean) {
    if (!saved) return;
    busy = true;
    try { await app.setExtra("pill", { ...saved, enabled }); }
    catch { msg = { ok: false, text: "The app could not save the pill tracker." }; }
    finally { busy = false; }
  }

  async function remove() {
    busy = true;
    try { await app.setExtra("pill", null); editing = false; msg = null; }
    catch { msg = { ok: false, text: "The app could not remove the pill tracker." }; }
    finally { busy = false; }
  }
</script>

<Glass class="pillsetup">
  <h3>Pill tracker</h3>
  {#if !saved && !editing}
    <p class="s-hint">Track your pill pack on the Today screen and get a gentle note when you have not marked it.</p>
    <button type="button" class="s-btn block" onclick={open}>Set up pill tracker</button>
  {:else if editing}
    <fieldset class="types">
      <legend class="s-label">Pack type</legend>
      {#each PACK_TYPES as p (p.id)}
        <label class="opt" class:on={type === p.id}>
          <input type="radio" name="pill-type" value={p.id} bind:group={type} />
          <span class="t">{p.label}</span>
          <span class="s-hint">{p.hint}</span>
        </label>
      {/each}
    </fieldset>
    <div class="s-field">
      <label class="s-label" for="pill-start">First day of your first pack</label>
      <input id="pill-start" class="s-input" type="date" bind:value={start} />
      <p class="s-hint">Use the day you took pill 1. Any pack works, the app counts on from there.</p>
    </div>
    <div class="s-field">
      <label class="s-label" for="pill-time">Usual time</label>
      <input id="pill-time" class="s-input" type="time" bind:value={time} />
    </div>
    <div class="row">
      <button type="button" class="s-btn primary" disabled={busy} onclick={save}>Save pill tracker</button>
      <button type="button" class="s-btn quiet" disabled={busy} onclick={() => (editing = false)}>Cancel</button>
    </div>
  {:else if saved}
    <p class="s-hint">
      {PACK_TYPES.find((p) => p.id === saved.type)?.label} pack, started {saved.start}, usually at {saved.time}.
      {saved.enabled ? "" : "The tracker is off."}
    </p>
    <div class="row">
      <button type="button" class="s-btn" disabled={busy} onclick={open}>Edit setup</button>
      <button type="button" class="s-btn" disabled={busy} onclick={() => toggle(!saved.enabled)}>{saved.enabled ? "Turn off" : "Turn on"}</button>
      <button type="button" class="s-btn danger" disabled={busy} onclick={remove}>Remove setup</button>
    </div>
  {/if}
  {#if msg}<p class={msg.ok ? "s-ok" : "s-err"} role="status">{msg.text}</p>{/if}
</Glass>

<style>
  :global(.pillsetup) { display: grid; gap: 14px; }
  h3 { margin: 0; font-size: 18px; font-weight: 650; }
  .types { border: 0; padding: 0; margin: 0; display: grid; gap: 8px; }
  .types legend { padding: 0; margin-bottom: 6px; }
  .opt {
    display: grid; grid-template-columns: 1fr; gap: 2px; min-height: 52px; padding: 10px 14px; cursor: pointer; position: relative;
    border-radius: var(--r-s); border: 1px solid rgba(255, 255, 255, 0.16); background: rgba(10, 4, 18, 0.25);
  }
  .opt.on { border-color: var(--pearl); background: rgba(227, 216, 255, 0.1); }
  .opt input { position: absolute; opacity: 0; inset: 0; margin: 0; cursor: pointer; }
  .opt:has(input:focus-visible) { outline: 2px solid var(--pearl); outline-offset: 2px; }
  .t { font-weight: 620; }
  .row { display: flex; gap: 8px; flex-wrap: wrap; }
</style>
