<!-- Insights card for perimenopause mode. No props. Reads app state. -->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import Glass from "../ui/Glass.svelte";
  import { periInfo, periSummary } from "./modes";

  const p = $derived(periInfo(app.cycles, app.periods.at(-1)?.start ?? null, app.days, app.today));
  const per = (n: number) => (n === 0 ? "None" : n + " a month");
  const since = $derived(p.monthsSinceLast == null ? "No period logged" : p.monthsSinceLast < 1 ? p.daysSinceLast + " days" : p.monthsSinceLast + " months");
</script>

<Glass aria-label="Perimenopause">
  <h3>Perimenopause</h3>
  <p class="sum">{periSummary(p)}</p>
  <dl>
    <div><dt>Since last period</dt><dd>{since}</dd></div>
    <div><dt>Cycle length varies by</dt><dd>{p.variability == null ? "Not enough data" : "about " + p.variability + " days"}</dd></div>
    <div><dt>Longest jump between cycles</dt><dd>{p.maxJump == null ? "Not enough data" : p.maxJump + " days"}</dd></div>
    <div><dt>Cycles over 60 days</dt><dd>{p.cycles ? p.longCycles + " of the last " + p.cycles : "Not enough data"}</dd></div>
    <div><dt>Hot flashes</dt><dd>{per(p.perMonth.hotFlash)}</dd></div>
    <div><dt>Night sweats</dt><dd>{per(p.perMonth.nightSweat)}</dd></div>
    <div><dt>Other symptoms</dt><dd>{per(p.perMonth.peri)}</dd></div>
  </dl>
  <p class="note">Symptom counts cover the last 90 days. This is information, not a diagnosis.</p>
</Glass>

<style>
  h3 { margin: 0 0 8px; font-size: 18px; font-weight: 680; }
  .sum { margin: 0 0 14px; color: var(--text); }
  dl { margin: 0; display: grid; gap: 2px; }
  dl div { display: flex; justify-content: space-between; gap: 16px; padding: 9px 0; border-top: 1px solid rgba(255, 255, 255, 0.08); }
  dt { color: var(--text-2); }
  dd { margin: 0; font-weight: 620; text-align: right; }
  .note { margin: 10px 0 0; font-size: 13px; color: var(--text-3); }
</style>
