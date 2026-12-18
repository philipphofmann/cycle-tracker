<!--
  Symptom patterns. Shows which tags occur on which cycle day.
  Needs no props. Add it to the Insights view as <SymptomPatterns />.
-->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import Glass from "../ui/Glass.svelte";
  import { tagLabel } from "../core/tags";
  import { LUTEAL } from "../core/cycles";
  import { t } from "../i18n/index.svelte";
  import {
    GRID_DAYS, buildPatterns, needMoreText, peakWindow, rowSentence, topSentences, typicalOvulationDay,
  } from "./patterns";

  const hidden = $derived(app.settings.mode === "pregnancy");
  const labelOf = (id: string) => tagLabel(id, app.customTags);
  const data = $derived(buildPatterns(Object.values(app.days), app.periods, { today: app.today, excluded: app.excludedCycles }));
  const sentences = $derived(topSentences(data, labelOf));
  const ovulation = $derived(
    typicalOvulationDay(app.confirmed, app.excludedCycles, data.completed >= 2 ? { cycleLength: app.stats.cycleLength, luteal: app.stats.luteal ?? LUTEAL } : null),
  );

  let selected = $state<string | null>(null);
  const selectedRow = $derived(data.rows.find((r) => r.id === selected) ?? null);

  const W = 348, X0 = 6, step = W / GRID_DAYS, GAP = 1.5;
  const x = (day: number) => X0 + (day - 1) * step;
  const TICKS = [1, 7, 14, 21, 28, 35];

  const summary = $derived(
    data.rows.length
      ? t("Grid of {rows} symptoms over cycle days 1 to {days}, from {used} cycles.", { rows: data.rows.length, days: GRID_DAYS, used: data.used }) + " " +
        sentences.map((s) => s.text).join(" ")
      : "",
  );
</script>

{#if !hidden}
  <section class="patterns" aria-labelledby="sp-h">
    <h2 id="sp-h">{t("Symptom patterns")}</h2>
    {#if data.completed < 2}
      <Glass pad="16px"><p class="plain">{needMoreText(data.completed)}</p></Glass>
    {:else if data.rows.length === 0}
      <Glass pad="16px"><p class="plain">{t("No symptoms logged on cycle days 1 to {days} yet.", { days: GRID_DAYS })}</p></Glass>
    {:else}
      <Glass pad="10px 8px 8px">
        <p class="sr" id="sp-sum">{summary}</p>
        <div role="group" aria-label={t("Symptoms by cycle day")} aria-describedby="sp-sum">
          <svg viewBox="0 0 360 40" class="axis" aria-hidden="true">
            {#each TICKS as d}<text x={x(d) + step / 2} y="10" class="tick" text-anchor="middle">{d}</text>{/each}
            {#if data.periodLength}
              <rect x={x(1)} y="18" width={data.periodLength * step - GAP} height="4" rx="2" fill="var(--bloom)" />
              <text x={x(1)} y="36" class="mark" fill="var(--bloom-soft)">{data.periodLength === 1 ? t("Period 1 day") : t("Period {n} days", { n: data.periodLength })}</text>
            {/if}
            {#if ovulation}
              <path d="M{x(ovulation.day) + step / 2} 15 l5 5 l-5 5 l-5 -5 z" fill="var(--pearl)" />
              <text x={x(ovulation.day) + step / 2} y="36" class="mark" fill="var(--pearl)" text-anchor={ovulation.day > 28 ? "end" : "middle"}>{ovulation.estimated ? t("Ovulation about day {n}", { n: ovulation.day }) : t("Ovulation day {n}", { n: ovulation.day })}</text>
            {/if}
          </svg>
          <p class="axislbl">{t("Cycle day")}</p>
          {#each data.rows as r (r.id)}
            {@const on = selected === r.id}
            <button class="trow" class:on aria-pressed={on} onclick={() => (selected = on ? null : r.id)}>
              <span class="tname">{labelOf(r.id)}<span class="cnt">{t("{n} of {total} cycles", { n: r.cycles, total: data.used })}</span></span>
              <svg viewBox="0 0 360 18" aria-hidden="true">
                {#if data.periodLength}<rect x={x(1)} y="0" width={data.periodLength * step - GAP} height="18" rx="3" fill="var(--bloom)" opacity="0.1" />{/if}
                {#if ovulation}<rect x={x(ovulation.day)} y="0" width={step - GAP} height="18" rx="3" fill="var(--pearl)" opacity="0.14" />{/if}
                {#each r.share as s, i}
                  <rect x={x(i + 1)} y="1" width={step - GAP} height="16" rx="2.5"
                    fill={s > 0 ? "var(--iris)" : "rgba(255,255,255,0.07)"} opacity={s > 0 ? 0.25 + 0.75 * s : 1} />
                {/each}
              </svg>
            </button>
          {/each}
        </div>
        {#if selectedRow}
          <p class="detail" aria-live="polite">{rowSentence(selectedRow, labelOf(selectedRow.id), data.reached, peakWindow(selectedRow, data.reached))}</p>
        {/if}
        <div class="legend">
          <span class="ramp" aria-hidden="true"></span>{t("Few cycles to all cycles")}
          <span class="band">{data.used === 1 ? t("Based on 1 cycle. Tap a row for details.") : t("Based on {n} cycles. Tap a row for details.", { n: data.used })}</span>
        </div>
      </Glass>
      {#if sentences.length}
        <ul class="sent">
          {#each sentences as s (s.id)}<li>{s.text}</li>{/each}
        </ul>
      {:else}
        <p class="note">{t("No symptom repeats on the same day yet. Keep logging.")}</p>
      {/if}
    {/if}
  </section>
{/if}

<style>
  .patterns h2 { margin: 28px 4px 10px; font-size: 17px; font-weight: 650; letter-spacing: 0.01em; color: var(--text); }
  .plain { margin: 0; color: var(--text-2); font-size: 14.5px; }
  svg { display: block; width: 100%; height: auto; overflow: visible; }
  .tick { fill: var(--text-2); font-size: 11px; font-family: var(--font-ui); }
  .mark { font-size: 10.5px; font-family: var(--font-ui); font-weight: 550; }
  .axislbl { margin: 0 0 4px; text-align: center; font-size: 11.5px; color: var(--text-3); }
  .trow { display: block; width: 100%; min-height: 44px; padding: 6px 4px 6px; background: none; border: 0; border-top: 1px solid rgba(255,255,255,0.07); border-radius: 0; text-align: left; cursor: pointer; color: var(--text); font: inherit; }
  .trow:first-of-type { border-top: 0; }
  .trow.on { background: rgba(255,255,255,0.08); border-radius: 10px; }
  .tname { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 14px; font-weight: 580; margin: 0 2px 3px; }
  .cnt { font-size: 12px; font-weight: 450; color: var(--text-3); white-space: nowrap; }
  .detail { margin: 8px 6px 2px; font-size: 14px; color: var(--text); }
  .legend { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; margin: 10px 8px 2px; font-size: 12.5px; color: var(--text-2); }
  .ramp { width: 36px; height: 10px; border-radius: 5px; background: linear-gradient(90deg, rgba(143,123,255,0.25), var(--iris)); }
  .band { color: var(--text-3); flex-basis: 100%; }
  .sent { list-style: none; margin: 12px 4px 0; padding: 0; display: grid; gap: 8px; font-size: 14.5px; color: var(--text-2); }
  .note { margin: 10px 4px 0; font-size: 14px; color: var(--text-2); }
  .sr { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip-path: inset(50%); white-space: nowrap; border: 0; }
</style>
