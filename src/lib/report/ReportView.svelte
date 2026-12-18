<!-- Doctor report. A light page over the app. Print CSS hides everything else. -->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import { APP_NAME } from "../brand";
  import { today } from "../core/dates";
  import { t, fmtDay } from "../i18n/index.svelte";
  import { bbtPath, buildReport, phaseLabel, NORMAL_MAX, NORMAL_MIN, type RangeCount } from "./report";

  let { onclose }: { onclose: () => void } = $props();

  let count = $state<RangeCount>(6);
  const report = $derived(
    buildReport(
      {
        days: Object.values(app.days),
        periods: app.periods,
        cycles: app.cycles,
        stats: app.stats,
        predictions: app.predictions,
        customTags: app.customTags,
      },
      count,
    ),
  );
  const chart = $derived(bbtPath(report.bbt, 640, 180));
  const W = 640, H = 180;
  const fmt = (d: string) => fmtDay(d, { day: "numeric", month: "short", year: "numeric" });
  const days = (n: number) => (n === 1 ? t("1 day") : t("{n} days", { n }));
  const num = (n: number | null) => (n == null ? t("No data") : days(n));

  /** Moves the overlay to body so print CSS can hide the app root. */
  function portal(node: HTMLElement) {
    document.body.appendChild(node);
    return { destroy: () => node.remove() };
  }

  // The app view is hidden while printing. Only .report-page shows.
  $effect(() => {
    document.documentElement.classList.add("report-open");
    return () => document.documentElement.classList.remove("report-open");
  });
</script>

<div class="report-overlay" use:portal role="dialog" aria-modal="true" aria-label={t("Doctor report")}>
  <div class="bar no-print">
    <div class="seg" role="group" aria-label={t("Range")}>
      {#each [3, 6, 12] as n}
        <button class="opt" class:on={count === n} aria-pressed={count === n} onclick={() => (count = n as RangeCount)}>{t("Last {n} cycles", { n })}</button>
      {/each}
    </div>
    <div class="acts">
      <button class="btn main" onclick={() => window.print()}>{t("Print or save as PDF")}</button>
      <button class="btn" onclick={onclose}>{t("Close")}</button>
    </div>
  </div>

  <article class="report-page">
    <header>
      <h1>{t("Cycle report")}</h1>
      <p class="sub">
        {#if report.start && report.end}{t("{from} to {to}", { from: fmt(report.start), to: fmt(report.end) })}{:else}{t("No complete cycles logged yet")}{/if}
        <span class="made">{t("Created {date} with {app}", { date: fmt(today()), app: APP_NAME })}</span>
      </p>
    </header>

    <section class="sum">
      <div><span class="k">{t("Cycles")}</span><span class="v">{report.cycles.length}</span></div>
      <div><span class="k">{t("Average cycle")}</span><span class="v">{num(report.avgCycle)}</span></div>
      <div><span class="k">{t("Average period")}</span><span class="v">{num(report.avgPeriod)}</span></div>
      <div><span class="k">{t("Variation")}</span><span class="v">{report.variation == null ? t("No data") : days(report.variation)}</span></div>
      <div><span class="k">{t("Shortest and longest")}</span><span class="v">{report.cycleMin == null ? t("No data") : t("{min} and {max} days", { min: report.cycleMin, max: report.cycleMax ?? 0 })}</span></div>
    </section>

    {#if report.cycles.length}
      <section>
        <h2>{t("Cycles")}</h2>
        <table>
          <thead><tr><th>{t("Start")}</th><th class="r">{t("Cycle length")}</th><th class="r">{t("Period length")}</th><th></th></tr></thead>
          <tbody>
            {#each report.cycles as c}
              <tr class:flag={c.flagged}>
                <td>{fmt(c.start)}</td>
                <td class="r">{days(c.length)}</td>
                <td class="r">{days(c.periodLength)}</td>
                <td>{c.flagged ? (c.length < NORMAL_MIN ? t("Short") : t("Long")) : ""}</td>
              </tr>
            {/each}
          </tbody>
        </table>
        <p class="note">
          {#if report.flagged.length}
            {report.flagged.length === 1
              ? t("1 of {total} cycles falls outside {min} to {max} days.", { total: report.cycles.length, min: NORMAL_MIN, max: NORMAL_MAX })
              : t("{n} of {total} cycles fall outside {min} to {max} days.", { n: report.flagged.length, total: report.cycles.length, min: NORMAL_MIN, max: NORMAL_MAX })}
          {:else}
            {t("All cycles fall within {min} to {max} days.", { min: NORMAL_MIN, max: NORMAL_MAX })}
          {/if}
        </p>
      </section>
    {/if}

    <section>
      <h2>{t("Most frequent symptoms")}</h2>
      {#if report.symptoms.length}
        <table>
          <thead><tr><th>{t("Symptom")}</th><th class="r">{t("Days logged")}</th><th>{t("Usual phase")}</th></tr></thead>
          <tbody>
            {#each report.symptoms as s}
              <tr><td>{s.label}</td><td class="r">{s.count}</td><td>{phaseLabel(s.phase)}</td></tr>
            {/each}
          </tbody>
        </table>
      {:else}
        <p class="note">{t("No symptoms logged in this range.")}</p>
      {/if}
    </section>

    {#if chart}
      <section>
        <h2>{t("Basal body temperature")}</h2>
        <svg viewBox="0 0 {W} {H}" role="img" aria-label={t("Basal body temperature chart")} class="chart">
          <line x1="12" y1="12" x2={W - 12} y2="12" class="grid" />
          <line x1="12" y1={H - 12} x2={W - 12} y2={H - 12} class="grid" />
          <text x="14" y="9" class="ax">{chart.max.toFixed(1)} °C</text>
          <text x="14" y={H - 14} class="ax">{chart.min.toFixed(1)} °C</text>
          <path d={chart.d} class="line" />
          {#each chart.dots as [x, y]}<circle cx={x} cy={y} r="2.5" class="dot" />{/each}
        </svg>
        <p class="note">{t("{from} to {to}, {n} readings.", { from: fmt(report.bbt[0].date), to: fmt(report.bbt[report.bbt.length - 1].date), n: report.bbt.length })}</p>
      </section>
    {/if}

    {#if report.meds.length}
      <section>
        <h2>{t("Medication and supplements")}</h2>
        <ul class="tags">
          {#each report.meds as m}<li>{m.label}, {days(m.count)}</li>{/each}
        </ul>
      </section>
    {/if}

    {#if report.notes.length}
      <section>
        <h2>{t("Notes")}</h2>
        <dl class="notes">
          {#each report.notes as n}<dt>{fmt(n.date)}</dt><dd>{n.text}</dd>{/each}
        </dl>
      </section>
    {/if}

    <footer>{t("Created from self-tracked data. Cycle lengths come from logged bleeding days. It does not replace a medical assessment.")}</footer>
  </article>
</div>

<style>
  .report-overlay {
    position: fixed; inset: 0; z-index: 1000; overflow-y: auto;
    background: #e9e6ee; color: #1b1420; padding: 0 0 40px;
    font-family: var(--font-ui);
  }
  .bar {
    position: sticky; top: 0; z-index: 2; display: flex; flex-wrap: wrap; gap: 10px; justify-content: space-between; align-items: center;
    padding: calc(10px + env(safe-area-inset-top)) 16px 10px; background: rgba(23, 13, 34, 0.94); color: var(--text);
    /* The bar stays dark in both themes. The page below is always a white sheet. */
    --text: #f7eef8; --text-2: rgba(247, 238, 248, 0.68); --glass-fill-strong: rgba(255, 255, 255, 0.13); --glass-edge: rgba(255, 255, 255, 0.22); --focus: #e3d8ff;
    -webkit-backdrop-filter: blur(20px); backdrop-filter: blur(20px);
  }
  .seg { display: flex; gap: 4px; padding: 3px; border-radius: 999px; background: rgba(255, 255, 255, 0.08); }
  .opt { min-height: 44px; padding: 0 14px; border: 0; border-radius: 999px; background: none; color: var(--text-2); font: inherit; font-weight: 600; cursor: pointer; }
  .opt.on { background: var(--glass-fill-strong); color: var(--text); box-shadow: inset 0 0 0 1px var(--glass-edge); }
  .acts { display: flex; gap: 8px; }
  .btn {
    min-height: 44px; padding: 0 18px; border-radius: 999px; cursor: pointer; font: inherit; font-weight: 620;
    border: 1px solid var(--glass-edge); background: var(--glass-fill-strong); color: var(--text);
  }
  .btn.main { background: linear-gradient(135deg, var(--bloom-soft), var(--bloom)); border-color: transparent; color: #2a0612; }
  .opt:focus-visible, .btn:focus-visible { outline: 2px solid var(--pearl); outline-offset: 2px; }

  .report-page {
    max-width: 820px; margin: 18px auto; padding: 40px 44px; background: #fff; color: #1b1420;
    border-radius: 6px; box-shadow: 0 10px 40px rgba(0, 0, 0, 0.25); line-height: 1.45; font-size: 14px;
  }
  h1 { margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -0.01em; }
  h2 { margin: 26px 0 8px; font-size: 16px; font-weight: 700; padding-bottom: 4px; border-bottom: 1px solid #d9d3e0; }
  .sub { margin: 4px 0 0; color: #5a4f66; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 6px; }
  .made { color: #7b7088; }
  .sum { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-top: 22px; }
  .sum > div { padding: 10px 12px; border: 1px solid #d9d3e0; border-radius: 8px; display: grid; gap: 2px; }
  .k { font-size: 12px; color: #5a4f66; }
  .v { font-size: 17px; font-weight: 700; }
  table { width: 100%; border-collapse: collapse; }
  th, td { padding: 6px 8px; text-align: left; border-bottom: 1px solid #ebe7f0; }
  th { font-size: 12px; font-weight: 650; color: #5a4f66; }
  .r { text-align: right; }
  tr.flag td { background: #fdecef; font-weight: 600; }
  .note { margin: 8px 0 0; color: #5a4f66; font-size: 13px; }
  .chart { width: 100%; height: auto; display: block; }
  .grid { stroke: #d9d3e0; stroke-width: 1; }
  .ax { font-size: 10px; fill: #5a4f66; }
  .line { fill: none; stroke: #c2185b; stroke-width: 2; stroke-linejoin: round; }
  .dot { fill: #c2185b; }
  .tags { margin: 0; padding-left: 18px; }
  .notes { margin: 0; display: grid; grid-template-columns: max-content 1fr; gap: 4px 16px; }
  .notes dt { color: #5a4f66; }
  .notes dd { margin: 0; white-space: pre-wrap; }
  footer { margin-top: 28px; padding-top: 10px; border-top: 1px solid #d9d3e0; font-size: 12px; color: #7b7088; }

  @media (max-width: 600px) { .report-page { margin: 0; border-radius: 0; padding: 24px 18px; } }

  @media print {
    .no-print { display: none !important; }
    .report-overlay { position: static; overflow: visible; background: #fff; padding: 0; }
    .report-page { max-width: none; margin: 0; padding: 0; box-shadow: none; border-radius: 0; }
    tr, section { break-inside: avoid; }
    tr.flag td { background: #fdecef; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    :global(html.report-open body > *:not(.report-overlay)) { display: none !important; }
  }
</style>
