<script lang="ts">
  import { app } from "../state/app.svelte";
  import Glass from "../ui/Glass.svelte";
  import { t, fmtDay } from "../i18n/index.svelte";
  import { tagLabel } from "../core/tags";
  import { flowRows, heaviestDay, FLOW_DAYS, type FlowCell } from "./flowchart";

  const rows = $derived(flowRows(app.cycles, app.days));
  const heavy = $derived(heaviestDay(rows));
  const hasAny = $derived(rows.some((r) => r.cells.some((c) => c.flow || c.pain)));
  const FLOW_LABEL = { spotting: "Spotting flow", light: "Light flow", medium: "Medium flow", heavy: "Heavy flow" } as const;
  const PAIN_LABEL = { 1: "Mild", 2: "Moderate", 3: "Severe" } as const;
  const OPACITY = { spotting: 0.25, light: 0.45, medium: 0.72, heavy: 1 } as const;

  let open = $state<string | null>(null);
  const openCell = $derived.by<FlowCell | null>(() => {
    for (const r of rows) for (const c of r.cells) if (c.date === open) return c;
    return null;
  });
  const fmt = (d: string) => fmtDay(d, { month: "short", day: "numeric" });
  const cellLabel = (c: FlowCell) =>
    [t("Day {n}", { n: c.day }), fmt(c.date), c.flow ? t(FLOW_LABEL[c.flow]) : t("No flow logged"), c.pain ? t("Pain {level}", { level: t(PAIN_LABEL[c.pain]) }) : ""].filter(Boolean).join(", ");
  const logged = (c: FlowCell) => c.tags.map((id) => tagLabel(id, app.customTags)).join(", ");
</script>

{#if hasAny}
  <section>
    <h2>{t("Flow and pain")}</h2>
    <Glass pad="14px 12px 12px">
      <div class="head" aria-hidden="true">
        <span class="lab"></span>
        {#each Array.from({ length: FLOW_DAYS }, (_, i) => i + 1) as d}<span>{d}</span>{/each}
      </div>
      {#each rows as r}
        <div class="row" role="group" aria-label={t("Cycle from {date}", { date: fmt(r.start) })}>
          <span class="lab">{fmt(r.start)}</span>
          {#each r.cells as c}
            <button class="cell" class:on={open === c.date} class:empty={!c.flow} style="--a: {c.flow ? OPACITY[c.flow] : 0}" aria-pressed={open === c.date} aria-label={cellLabel(c)} onclick={() => (open = open === c.date ? null : c.date)}>
              {#if c.pain}<span class="pain" aria-hidden="true">{#each Array.from({ length: c.pain }) as _}<i></i>{/each}</span>{/if}
            </button>
          {/each}
        </div>
      {/each}
      {#if openCell}
        <div class="readout">
          <Glass strong pad="6px 10px" radius="12px">
            <span class="r1">{t("Day {n}", { n: openCell.day })}, {fmtDay(openCell.date, { month: "short", day: "numeric", year: "numeric" })}</span>
            <span class="r2">{openCell.flow ? t(FLOW_LABEL[openCell.flow]) : t("No flow logged")}{openCell.pain ? ", " + t("Pain {level}", { level: t(PAIN_LABEL[openCell.pain]) }) : ""}</span>
            {#if logged(openCell)}<span class="r2">{logged(openCell)}</span>{/if}
          </Glass>
        </div>
      {/if}
      <div class="legend">
        <span class="steps" aria-hidden="true"><i style="--a:0.25"></i><i style="--a:0.45"></i><i style="--a:0.72"></i><i style="--a:1"></i></span>
        {t("Spotting to heavy")}
        <span class="dots" aria-hidden="true"><i></i><i></i></span>{t("Dots show pain")}
      </div>
    </Glass>
    {#if heavy}<p class="note">{t("Your heaviest day is usually day {n}.", { n: heavy })}</p>{/if}
  </section>
{/if}

<style>
  h2 { margin: 28px 4px 10px; font-size: 17px; font-weight: 650; letter-spacing: 0.01em; color: var(--text); }
  .head, .row { display: grid; grid-template-columns: 48px repeat(8, 1fr); gap: 4px; align-items: center; }
  .head { font-size: 11.5px; color: var(--text-3); text-align: center; margin-bottom: 4px; font-variant-numeric: tabular-nums; }
  .row { margin-top: 4px; }
  .lab { font-size: 12px; color: var(--text-3); white-space: nowrap; text-align: left; }
  .cell { position: relative; display: grid; place-items: center; width: 100%; height: 34px; align-self: center; margin: 0; padding: 0; border: 0; border-radius: 10px; cursor: pointer; color: var(--on-fill); background: color-mix(in srgb, var(--bloom) calc(var(--a) * 100%), rgba(var(--wh), 0.06)); }
  .cell.empty { background: rgba(var(--wh), 0.05); }
  .cell:active { transform: scale(0.94); }
  .cell.on { outline: 2px solid var(--text); outline-offset: 1px; }
  .cell:focus-visible { outline: 2px solid var(--iris-t); outline-offset: 1px; }
  .pain { display: flex; gap: 2px; }
  .pain i, .dots i { width: 5px; height: 5px; border-radius: 50%; background: #fff; box-shadow: 0 0 0 1px rgba(20,10,30,0.55); display: block; }
  .readout { margin-top: 10px; }
  .readout :global(.glass) { display: grid; gap: 1px; }
  .r1 { font-size: 12.5px; font-weight: 650; }
  .r2 { font-size: 12px; color: var(--text-2); }
  .legend { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; margin: 10px 4px 2px; font-size: 12.5px; color: var(--text-2); }
  .steps { display: inline-flex; gap: 2px; }
  .steps i { width: 14px; height: 10px; border-radius: 3px; background: color-mix(in srgb, var(--bloom) calc(var(--a) * 100%), rgba(var(--wh), 0.06)); }
  .dots { display: inline-flex; gap: 2px; margin-left: 6px; }
  .note { margin: 10px 4px 0; font-size: 14px; color: var(--text-2); }
  @media (prefers-reduced-motion: reduce) { .cell:active { transform: none; } }
</style>
