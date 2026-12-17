<!-- Section for the You screen. No props. Starts, edits or ends a pregnancy. -->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import Glass from "../ui/Glass.svelte";
  import "../settings/form.css";
  import { isPregnancy, lmpProblem, pregnancyInfo } from "./modes";

  const saved = $derived(app.extra<unknown>("pregnancy"));
  const active = $derived(isPregnancy(saved) ? saved : null);
  const lastStart = $derived(app.periods.at(-1)?.start ?? "");
  let lmp = $state("");
  let touched = $state(false);
  let confirmEnd = $state(false);
  let busy = $state(false);
  let msg = $state("");

  const value = $derived(touched ? lmp : (active?.lmp ?? lastStart));
  const problem = $derived(value ? lmpProblem(value, app.today) : "Enter the first day of your last period.");
  const preview = $derived(!problem ? pregnancyInfo(value, app.today) : null);

  async function save() {
    if (problem) return;
    busy = true; msg = "";
    try { await app.setExtra("pregnancy", { lmp: value }); msg = active ? "Date saved." : "Pregnancy started."; touched = false; }
    catch { msg = "The app could not save this."; }
    busy = false;
  }
  async function end() {
    busy = true; msg = "";
    try { await app.setExtra("pregnancy", null); confirmEnd = false; touched = false; msg = "Pregnancy ended. Your logged days stay."; }
    catch { msg = "The app could not save this."; }
    busy = false;
  }
</script>

<Glass aria-label="Pregnancy">
  <h3>Pregnancy</h3>
  <div class="s-field">
    <label class="s-label" for="preg-lmp">First day of your last period</label>
    <input id="preg-lmp" class="s-input" type="date" max={app.today} value={value}
      oninput={(e) => { lmp = e.currentTarget.value; touched = true; }} />
    {#if !touched && !active && lastStart}<p class="s-hint">Filled in from your last logged period.</p>{/if}
  </div>
  {#if problem && touched}<p class="s-err">{problem}</p>{/if}
  {#if preview}<p class="s-hint">Due date {preview.dueDate}. Week {preview.week}, day {preview.day}.</p>{/if}
  <div class="actions">
    <button class="s-btn primary" disabled={!!problem || busy} onclick={save}>{active ? "Save date" : "Start pregnancy"}</button>
    {#if active && !confirmEnd}<button class="s-btn quiet" onclick={() => (confirmEnd = true)}>End pregnancy</button>{/if}
  </div>
  {#if confirmEnd}
    <p class="s-hint">This removes the pregnancy card. Your logged days stay.</p>
    <div class="actions">
      <button class="s-btn danger" disabled={busy} onclick={end}>Yes, end pregnancy</button>
      <button class="s-btn quiet" onclick={() => (confirmEnd = false)}>Keep it</button>
    </div>
  {/if}
  {#if msg}<p class="s-ok" role="status">{msg}</p>{/if}
</Glass>

<style>
  h3 { margin: 0 0 12px; font-size: 18px; font-weight: 680; }
  .actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 14px; }
</style>
