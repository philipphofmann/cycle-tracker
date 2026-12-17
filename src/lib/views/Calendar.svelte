<script lang="ts">
  import { onMount, tick } from "svelte";
  import { app } from "../state/app.svelte";
  import { addMonths, monthStart, type ISODate } from "../core/dates";
  import type { DayEntry } from "../core/model";
  import Glass from "../ui/Glass.svelte";
  import MonthGrid from "../calendar/MonthGrid.svelte";

  const thisMonth = $derived(monthStart(app.today));
  const months = $derived(Array.from({ length: 19 }, (_, i) => addMonths(thisMonth, i - 12)));
  let editMode = $state(false);

  async function pick(d: ISODate) {
    if (!editMode) { app.editing = d; return; }
    const cur = app.days[d];
    const next: DayEntry = { ...(cur ?? { tags: [] }), date: d, tags: cur?.tags ? [...cur.tags] : [], updatedAt: Date.now() };
    if (cur?.flow) delete next.flow; else next.flow = "medium";
    await app.saveDay(next);
  }

  onMount(async () => {
    await tick();
    document.querySelector(`[data-month="${thisMonth.slice(0, 7)}"]`)?.scrollIntoView({ block: "start" });
  });
</script>

<div class="scrim top" aria-hidden="true"></div>
<div class="scrim bottom" aria-hidden="true"></div>

<div class="bar">
  <h1 class="ttl">Calendar</h1>
  <Glass strong class="pill" radius="999px" pad="0">
    <button class="tog" class:on={editMode} aria-pressed={editMode} onclick={() => (editMode = !editMode)}>
      {editMode ? "Done" : "Edit period"}
    </button>
  </Glass>
</div>
{#if editMode}<p class="hint">Tap days to mark your period.</p>{/if}

<Glass class="legend" radius="var(--r-m)" pad="12px 16px">
  <ul>
    <li><i class="k logged"></i>Period</li>
    <li><i class="k pred"></i>Predicted period</li>
    {#if app.settings.showFertility}
      <li><i class="k band"></i>Fertile window</li>
      <li><i class="k ovu"></i>Ovulation</li>
    {/if}
    <li><i class="k mark"></i>Notes or tags</li>
  </ul>
</Glass>

<div class="months">
  {#each months as m (m)}<MonthGrid month={m} onpick={pick} />{/each}
</div>

<style>
  .scrim { position: fixed; left: 0; right: 0; z-index: 4; pointer-events: none; }
  .scrim.top { top: 0; height: 88px; background: linear-gradient(to bottom, color-mix(in oklab, var(--ink) 94%, transparent) 60%, transparent); }
  .scrim.bottom { bottom: 0; height: 112px; background: linear-gradient(to top, color-mix(in oklab, var(--ink) 94%, transparent) 50%, transparent); }
  .bar { position: sticky; top: calc(var(--safe-top) + 8px); z-index: 5; margin-bottom: 12px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .ttl { margin: 0; font-size: 30px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.2; }
  :global(.pill) { flex: none; }
  .tog {
    display: block; min-height: 44px; padding: 0 20px; border-radius: 999px; border: 1px solid var(--glass-edge);
    background: transparent; color: var(--text); font-weight: 600; font-size: 15px; cursor: pointer;
  }
  .tog.on { background: var(--bloom); border-color: transparent; color: var(--ink); min-height: 48px; }
  .hint { margin: -4px 4px 12px; font-size: 14px; color: var(--text-2); }
  :global(.legend) { margin-bottom: 22px; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 8px 18px; font-size: 13px; color: var(--text-2); }
  li { display: flex; align-items: center; gap: 8px; }
  .k { display: inline-block; width: 16px; height: 16px; border-radius: 50%; position: relative; }
  .k.logged { background: var(--bloom); }
  .k.pred { border: 1.5px dashed var(--bloom); }
  .k.band { width: 22px; border-radius: 8px; background: color-mix(in oklab, var(--iris) 40%, transparent); }
  .k.ovu { width: 8px; height: 8px; background: var(--pearl); margin: 0 4px; box-shadow: 0 0 6px var(--pearl); }
  .k.mark { width: 5px; height: 5px; background: var(--text-2); margin: 0 5px; }
</style>
