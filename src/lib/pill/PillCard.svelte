<!--
  Pill pack card for the Today screen. No props. It reads app.extra("pill") and app.today.
  Shows nothing when the tracker is off or the first pack has not started.
-->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import { addDays, diffDays } from "../core/dates";
  import type { DayEntry } from "../core/model";
  import Glass from "../ui/Glass.svelte";
  import "../settings/form.css";
  import { isOverdue, markOf, nextBreak, nextMark, packCells, packSummary, parseConfig, pillInfo, withMark, type Mark } from "./pill";

  const cfg = $derived(parseConfig(app.extra("pill")));
  const on = $derived(cfg?.enabled ? cfg : null);
  const info = $derived(on ? pillInfo(on, app.today) : null);
  const cells = $derived(on ? packCells(on, app.today) : []);
  const mark = (d: string): Mark => markOf(app.days[d]?.tags ?? []);
  const todayMark = $derived(markOf(app.days[app.today]?.tags ?? []));
  const brk = $derived(on ? nextBreak(on, app.today) : null);
  const summary = $derived(packSummary(cells, mark));

  let now = $state(new Date());
  $effect(() => {
    const id = setInterval(() => (now = new Date()), 60_000);
    return () => clearInterval(id);
  });
  const overdue = $derived(on ? isOverdue(on, app.today, app.days[app.today]?.tags ?? [], now) : false);

  let busy = $state(false);
  async function set(date: string, m: Mark) {
    if (busy) return;
    busy = true;
    try {
      const cur: DayEntry = app.days[date] ?? { date, tags: [], updatedAt: 0 };
      await app.saveDay({ ...$state.snapshot(cur), date, tags: withMark(cur.tags, m) });
    } finally { busy = false; }
  }

  const fmt = (d: string) => new Date(d + "T12:00:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" });
  function breakText(): string {
    if (!info || !on) return "";
    if (!info.active && info.breakEnds) return `Break day. The next pill is on ${fmt(addDays(info.breakEnds, 1))}.`;
    if (!brk) return "Continuous pack. You take a pill every day.";
    return brk.inDays === 1 ? "Your break starts tomorrow." : `Your break starts in ${brk.inDays} days, on ${fmt(brk.start)}.`;
  }
  function label(c: { date: string; day: number; active: boolean }): string {
    const m = c.active ? mark(c.date) : null;
    const state = !c.active ? "break day" : m === "taken" ? "taken" : m === "missed" ? "missed" : diffDays(app.today, c.date) > 0 ? "upcoming" : "not marked";
    return `${fmt(c.date)}, day ${c.day}, ${state}`;
  }
</script>

{#if on && info}
  <Glass class="pill" aria-label="Pill pack">
    <div class="head">
      <div>
        <h3>Pill pack {info.pack}</h3>
        <p class="s-hint">{#if info.active}Pill {info.pill} of {info.pillsInPack}, usually at {on.time}.{:else}{breakText()}{/if}</p>
      </div>
      <span class="count" aria-label="{summary.taken} of {info.pillsInPack} pills taken">{summary.taken}/{info.pillsInPack}</span>
    </div>

    {#if overdue}
      <p class="note" role="status"><i aria-hidden="true"></i>Not marked yet. It was due at {on.time}.</p>
    {/if}

    <div class="grid" role="group" aria-label="Pill pack days">
      {#each cells as c (c.date)}
        {@const m = c.active ? mark(c.date) : null}
        {@const isToday = c.date === app.today}
        {@const future = diffDays(app.today, c.date) > 0}
        {#if c.active && !future}
          <button type="button" class="pillcell" class:taken={m === "taken"} class:missed={m === "missed"} class:today={isToday} class:past={m === null}
            aria-label={label(c)} onclick={() => set(c.date, nextMark(m))}>
            <span>{c.day}</span>
          </button>
        {:else}
          <span class="pillcell" class:rest={!c.active} class:today={isToday} class:future={c.active && future} role="img" aria-label={label(c)}><span>{c.day}</span></span>
        {/if}
      {/each}
    </div>

    <div class="actions" class:pair={info.active && todayMark === null}>
      {#if !info.active}
        <p class="s-hint">No pill today.</p>
      {:else if todayMark === "taken"}
        <p class="s-ok">Taken today.</p>
        <button type="button" class="s-btn quiet" disabled={busy} onclick={() => set(app.today, null)}>Undo</button>
      {:else if todayMark === "missed"}
        <p class="s-err">Marked as missed.</p>
        <button type="button" class="s-btn quiet" disabled={busy} onclick={() => set(app.today, null)}>Undo</button>
      {:else}
        <button type="button" class="act main" disabled={busy} onclick={() => set(app.today, "taken")}>Mark as taken</button>
        <button type="button" class="act alt" disabled={busy} onclick={() => set(app.today, "missed")}>Mark as missed</button>
      {/if}
    </div>
    {#if info.active}<p class="s-hint foot">{breakText()}</p>{/if}
  </Glass>
{/if}

<style>
  :global(.pill) { display: grid; gap: 14px; }
  .head { display: flex; justify-content: space-between; gap: 12px; align-items: flex-start; }
  h3 { margin: 0; font-size: 18px; font-weight: 650; }
  .head p { margin: 2px 0 0; }
  .count { font-variant-numeric: tabular-nums; font-weight: 650; color: var(--text-2); padding-top: 2px; }
  .note {
    margin: 0; padding: 10px 14px; border-radius: var(--r-s); font-size: 13px; font-weight: 560;
    display: flex; align-items: center; gap: 10px;
    background: color-mix(in srgb, var(--apricot) 14%, transparent); border: 1px solid color-mix(in srgb, var(--apricot) 40%, transparent); color: var(--apricot);
  }
  .note i { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--apricot); }
  .grid { display: grid; grid-template-columns: repeat(7, minmax(0, 38px)); justify-content: space-between; gap: 8px; }
  .pillcell {
    width: 100%; aspect-ratio: 1; min-width: 0; border-radius: 50%; display: grid; place-items: center;
    font-size: 13px; font-variant-numeric: tabular-nums; color: var(--text-2);
    background: var(--glass-fill); border: 1px solid var(--glass-edge);
    padding: 0; cursor: default; box-sizing: border-box;
  }
  button.pillcell { cursor: pointer; transition: transform 0.15s, background 0.2s; position: relative; }
  button.pillcell::after { content: ""; position: absolute; inset: -3px; border-radius: 50%; }
  button.pillcell:active { transform: scale(0.92); }
  .pillcell.past { background: color-mix(in srgb, var(--apricot) 16%, transparent); border-color: transparent; }
  .pillcell.rest { background: none; border: 1px dashed var(--text-3); color: var(--text-3); }
  .pillcell.taken { background: color-mix(in srgb, var(--mint) 22%, transparent); border-color: transparent; color: var(--mint); font-weight: 650; }
  .pillcell.missed { background: rgba(255, 61, 110, 0.16); border-color: rgba(255, 61, 110, 0.55); color: var(--bloom-soft); }
  .pillcell.today { border: 2px solid var(--text); color: var(--text); font-weight: 650; }
  .actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
  .actions.pair { flex-wrap: nowrap; gap: 10px; }
  .act {
    min-height: 48px; border-radius: var(--r-s); font: inherit; font-size: 14px; padding: 0 8px; white-space: nowrap; cursor: pointer;
    border: 1px solid transparent;
  }
  .act.main { flex: 2; background: var(--bloom); color: var(--ink); font-weight: 600; }
  .act.alt { flex: 1; background: var(--glass-fill-strong); border-color: var(--glass-edge); color: var(--text); font-weight: 500; }
  .act:disabled { background: var(--glass-fill); color: var(--text-3); cursor: default; }
  .actions p { margin: 0; flex: 1; }
  .foot { margin: 0; }
</style>
