<script lang="ts">
  import { app } from "../state/app.svelte";
  import Glass from "../ui/Glass.svelte";
  import { PHASE_COLOR } from "../ui/phase";
  import { phaseTrends, TREND_PHASES, PHASE_SHORT } from "./trends";
  import { lowerLabel } from "../patterns/patterns";
  import { t } from "../i18n/index.svelte";

  const trends = $derived(
    phaseTrends(Object.values(app.days), app.periods, (d) => app.info(d).phase, app.customTags).filter((c) => c.rows.length > 0),
  );

  const W = 360, LABEL = 100, COL = (W - LABEL - 2) / TREND_PHASES.length, HEAD = 20, ROW = 30, CELL_H = 24;
  const colX = (i: number) => LABEL + 2 + i * COL;
  const height = (rows: number) => HEAD + rows * ROW;
</script>

{#if app.settings.mode !== "pregnancy"}
  <section>
    <h2>{t("Mood, energy and sleep by phase")}</h2>
    {#if trends.length === 0}
      <Glass pad="14px 16px"><p class="empty">{t("Log mood, energy or sleep on a few days to see how they change through your cycle.")}</p></Glass>
    {:else}
      {#each trends as c (c.id)}
        <Glass pad="14px 10px 12px" class="trend">
          <h3>{c.label}</h3>
          <svg viewBox="0 0 {W} {height(c.rows.length)}" role="img" aria-label={c.summary}>
            {#each TREND_PHASES as p, i}
              <text x={colX(i) + COL / 2} y="12" class="tick" text-anchor="middle">{t(PHASE_SHORT[p])}</text>
            {/each}
            {#each c.rows as r, ri}
              {@const y = HEAD + ri * ROW}
              <text x="4" y={y + 17} class="rowlbl">{r.label}</text>
              {#each TREND_PHASES as p, i}
                {@const cell = r.cells[p]}
                {#if cell.rate == null}
                  <rect x={colX(i) + 2} y={y + 3} width={COL - 4} height={CELL_H} rx="8" fill="none" stroke="rgba(var(--wh), 0.1)" />
                  <text x={colX(i) + COL / 2} y={y + 19} class="pct dim" text-anchor="middle">-</text>
                {:else}
                  <rect x={colX(i) + 2} y={y + 3} width={COL - 4} height={CELL_H} rx="8" fill={PHASE_COLOR[p]} fill-opacity={0.1 + 0.75 * cell.rate} />
                  <text x={colX(i) + COL / 2} y={y + 19} class="pct" class:on={cell.rate >= 0.5} text-anchor="middle">{Math.round(cell.rate * 100)}</text>
                {/if}
              {/each}
            {/each}
          </svg>
          <p class="sentence" class:muted={!c.difference}>{c.sentence}</p>
          <p class="foot">{t("Percent of days you logged {name}. A dash means fewer than 4 logged days.", { name: lowerLabel(c.label) })}</p>
        </Glass>
      {/each}
    {/if}
  </section>
{/if}

<style>
  section { margin-top: 0; }
  h2 { margin: 28px 4px 10px; font-size: 17px; font-weight: 650; letter-spacing: 0.01em; color: var(--text); }
  h3 { margin: 0 6px 6px; font-size: 14.5px; font-weight: 600; }
  section :global(.trend) { margin-top: 12px; }
  svg { display: block; width: 100%; height: auto; overflow: visible; }
  .tick { fill: var(--text-3); font-size: 10px; font-family: var(--font-ui); }
  .rowlbl { fill: var(--text); font-size: 12px; font-weight: 550; font-family: var(--font-ui); }
  .pct { fill: var(--text); font-size: 12px; font-weight: 600; font-family: var(--font-ui); font-variant-numeric: tabular-nums; text-anchor: middle; }
  .pct.on { fill: var(--on-fill); }
  .pct.dim { fill: var(--text-3); font-weight: 400; }
  .sentence { margin: 10px 6px 0; font-size: 14.5px; color: var(--text); }
  .sentence.muted { color: var(--text-2); }
  .foot { margin: 6px 6px 0; font-size: 12.5px; color: var(--text-3); }
  .empty { margin: 0; color: var(--text-2); font-size: 14.5px; }
</style>
