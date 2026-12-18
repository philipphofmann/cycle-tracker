<script lang="ts">
  import { app } from "../state/app.svelte";
  import Glass from "../ui/Glass.svelte";
  import PeriCard from "../modes/PeriCard.svelte";
  import HealthNotes from "../health/HealthNotes.svelte";
  import SymptomPatterns from "../patterns/SymptomPatterns.svelte";
  import PhaseTrends from "../trends/PhaseTrends.svelte";
  import FlowChart from "../insights/FlowChart.svelte";
  import EverythingTracked from "../overview/EverythingTracked.svelte";
  import { PHASE_COLOR } from "../ui/phase";
  import { t, fmtDay } from "../i18n/index.svelte";
  import { tagLabel } from "../core/tags";
  import { diffDays, addDays } from "../core/dates";
  import { lockAxis, rowFromY, stepRow } from "../gestures/insightsscrub";
  import type { Phase } from "../core/cycles";
  import {
    summarize, isOutsideNormal, periodsMissing, variationSentence, bbtSeries, scale,
    NORMAL_MIN, NORMAL_MAX, BBT_MIN_POINTS,
  } from "../insights/calc";

  const entries = $derived(Object.values(app.days));
  const kept = $derived(app.cycles.filter((c) => !app.excludedCycles.includes(c.start)));
  const summary = $derived(summarize(kept.length ? kept : app.cycles));
  const missing = $derived(periodsMissing(app.periods.length));

  const fmt = (d: string) => fmtDay(d, { month: "short", day: "numeric" });
  const fmtLong = (d: string) => fmtDay(d, { month: "short", day: "numeric", year: "2-digit" });

  /* Cycle history */
  const HIST_MAX = 12;
  const hist = $derived(app.cycles.slice(-HIST_MAX).reverse());
  const RW = 360, LEFT = 52, RIGHT = 34, TOP = 18, MIN_ROW_PX = 44;
  /* Rows are at least 44 px tall on screen. The viewBox scales with the card width. */
  let svgW = $state(0);
  const ROW = $derived(svgW > 0 ? Math.max(40, Math.ceil((MIN_ROW_PX * RW) / svgW)) : 46);
  const rowPx = $derived(svgW > 0 ? (ROW * svgW) / RW : ROW);
  const histMax = $derived(Math.max(NORMAL_MAX + 3, ...hist.map((c) => c.length)));
  const hx = $derived(scale(0, histMax, LEFT, RW - RIGHT));
  const histH = $derived(TOP - 8 + hist.length * ROW + 4);

  let openCycle = $state<string | null>(null);
  const openInfo = $derived(hist.find((c) => c.start === openCycle) ?? null);
  /* Drag across the chart to scrub from cycle to cycle. Tap and keys still work. */
  let scrubbed = $state(false);
  let svgEl = $state<SVGSVGElement | null>(null);
  let drag: { id: number; x: number; y: number; active: boolean; last: number; moved: boolean } | null = null;
  const histIndex = () => hist.findIndex((c) => c.start === openCycle);
  function pick(i: number, buzz = true) {
    const c = hist[i];
    if (!c || c.start === openCycle) return;
    openCycle = c.start;
    scrubbed = true;
    if (buzz && typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(8);
  }
  function svgY(e: PointerEvent) {
    const r = svgEl!.getBoundingClientRect();
    return ((e.clientY - r.top) / r.height) * histH;
  }
  function onDown(e: PointerEvent) {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, active: false, last: -1, moved: false };
  }
  function onMove(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id || !svgEl) return;
    if (!drag.active) {
      const axis = lockAxis(e.clientX - drag.x, e.clientY - drag.y);
      if (axis === null) return;
      if (axis === "y" && e.pointerType !== "mouse") { drag = null; return; }
      drag.active = true;
      drag.moved = true;
      try { svgEl.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    }
    const i = rowFromY(svgY(e), TOP - 8, ROW, hist.length);
    if (i !== drag.last) { drag.last = i; pick(i); }
  }
  function onUp(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return;
    const moved = drag.moved;
    drag = null;
    if (moved) { suppressClick = true; setTimeout(() => (suppressClick = false), 0); }
  }
  let suppressClick = false;
  function toggleRow(start: string) {
    if (suppressClick) return;
    scrubbed = false;
    openCycle = openCycle === start ? null : start;
  }
  function onKey(e: KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const i = stepRow(histIndex(), e.key === "ArrowDown" ? 1 : -1, hist.length);
    pick(i, false);
    scrubbed = true;
    svgEl?.querySelectorAll<SVGGElement>(".hrow")[i]?.focus();
  }
  const readTop = $derived(Math.max(0, histIndex()) * ROW + TOP - 8);
  const isOut = (start: string) => app.excludedCycles.includes(start);
  function toggleOut(start: string, out: boolean) {
    const cur = app.excludedCycles;
    app.setExtra("excludedCycles", out ? [...new Set([...cur, start])] : cur.filter((s) => s !== start));
  }

  /* BBT */
  const bbt = $derived(bbtSeries(entries, app.periods).slice(-90));
  const B = { w: 360, h: 170, l: 38, r: 10, t: 12, b: 26 };
  const bbtView = $derived.by(() => {
    if (!bbt.length) return null;
    const first = bbt[0].date, last = bbt[bbt.length - 1].date;
    const span = Math.max(1, diffDays(first, last));
    const vals = bbt.map((p) => p.value);
    const lo = Math.floor((Math.min(...vals) - 0.05) * 10) / 10, hi = Math.ceil((Math.max(...vals) + 0.05) * 10) / 10;
    const x = scale(0, span, B.l, B.w - B.r), y = scale(lo, hi, B.h - B.b, B.t);
    const colW = Math.max(3, x(1) - x(0));
    const pts = bbt.map((p) => ({ ...p, x: x(diffDays(first, p.date)), y: y(p.value) }));
    // Break the line where more than 3 days have no value.
    let path = "";
    pts.forEach((p, i) => {
      const gap = i > 0 && diffDays(bbt[i - 1].date, p.date) > 3;
      path += (i === 0 || gap ? "M" : "L") + p.x.toFixed(1) + " " + p.y.toFixed(1) + " ";
    });
    const bands = app.periods
      .filter((p) => p.end >= first && p.start <= last)
      .map((p) => {
        const s = Math.max(0, diffDays(first, p.start)), e = Math.min(span, diffDays(first, p.end));
        return { x: x(s) - colW / 2, w: x(e) - x(s) + colW };
      });
    // Coverline and ovulation marks for confirmed cycles that overlap the chart.
    const marks = app.confirmed
      .filter((c) => c.date >= first && c.date <= last)
      .map((c) => {
        const reading = bbt.find((p) => p.date === c.date);
        const yv = reading ? reading.value : c.coverline ?? (lo + hi) / 2;
        const from = c.baseStart && c.baseStart > first ? c.baseStart : first;
        const cover = c.coverline != null ? { y: y(c.coverline), x1: x(diffDays(first, from)), x2: x(Math.min(span, diffDays(first, app.periods.find((p) => p.start > c.date)?.start ?? last))) } : null;
        return { ...c, x: x(diffDays(first, c.date)), y: y(yv), cover };
      });
    return { first, last, lo, hi, y, pts, path, bands, marks };
  });
  const latestOv = $derived(bbtView?.marks.length ? bbtView.marks[bbtView.marks.length - 1] : null);

  const PRED_FEW = 3;
  let showAll = $state(false);
  const allPreds = $derived(app.predictions.slice(0, 12));
  const preds = $derived(showAll ? allPreds : allPreds.slice(0, PRED_FEW));
</script>

<header>
  <h1 class="display">{t("Insights")}</h1>
  <p class="sub">{t("What your history says, from data on this phone only.")}</p>
</header>

{#if !summary}
  <Glass class="empty" pad="26px 22px">
    <div class="orb" aria-hidden="true"></div>
    <h2 class="display">{missing === 1 ? t("Log one more period") : t("Log {n} periods", { n: missing })}</h2>
    <p>
      {#if app.periods.length === 0}
        {t("Insights need two logged periods to measure one full cycle. Start with your latest one, then add the one before it.")}
      {:else}
        {t("You have logged 1 period. One more gives you your first full cycle, and with it your averages and a chart.")}
      {/if}
    </p>
    <button class="primary" onclick={() => (app.editing = app.today)}>{t("Log a period day")}</button>
  </Glass>
{:else}
  <section class="cards" aria-label={t("Summary")}>
    <Glass class="card" pad="14px 16px 16px" style="--c: var(--iris)">
      <span class="lbl">{t("Average cycle")}</span>
      <span class="num display">{summary.cycleLength}<small>{t("days")}</small></span>
    </Glass>
    <Glass class="card" pad="14px 16px 16px" style="--c: var(--bloom)">
      <span class="lbl">{t("Average period")}</span>
      <span class="num display">{summary.periodLength}<small>{t("days")}</small></span>
    </Glass>
    <Glass class="card" pad="14px 16px 16px" style="--c: var(--mint)">
      <span class="lbl">{t("Variation")}</span>
      <span class="num display">±{summary.variation}<small>{t("days")}</small></span>
    </Glass>
    <Glass class="card" pad="14px 16px 16px" style="--c: var(--apricot)">
      <span class="lbl">{t("Cycles counted")}</span>
      <span class="num display">{summary.count}</span>
    </Glass>
  </section>
  <p class="explain">{variationSentence(summary.variation)}</p>
  {#if app.settings.mode === "perimenopause"}<div class="peri"><PeriCard /></div>{/if}

  <section>
    <h2>{t("Cycle history")}</h2>
    <Glass pad="14px 10px 10px">
      <div class="chart">
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <svg bind:this={svgEl} bind:clientWidth={svgW} class="histsvg" viewBox="0 0 {RW} {histH}" role="img" onpointerdown={onDown} onpointermove={onMove} onpointerup={onUp} onpointercancel={onUp} onkeydown={onKey} aria-label={t("Bar chart of your last {n} cycles. Each bar shows cycle length with the period part in pink.", { n: hist.length })}>
        <rect x={hx(NORMAL_MIN)} y={TOP - 8} width={hx(NORMAL_MAX) - hx(NORMAL_MIN)} height={hist.length * ROW} rx="8" fill="rgba(var(--wh), 0.05)" />
        <text x={hx(NORMAL_MIN)} y="9" class="tick" text-anchor="middle">{NORMAL_MIN}</text>
        <text x={hx(NORMAL_MAX)} y="9" class="tick" text-anchor="middle">{NORMAL_MAX}</text>
        {#each hist as c, i}
          {@const y = TOP - 8 + i * ROW}
          {@const flag = isOutsideNormal(c.length)}
          {@const by = y + (ROW - 20) / 2}
          {@const out = isOut(c.start)}
          <g class="hrow" class:out class:open={openCycle === c.start} role="button" tabindex="0" aria-expanded={openCycle === c.start}
            aria-label={out
              ? t("Cycle from {date}, {len} days, period {pl} days, left out of predictions", { date: fmtLong(c.start), len: c.length, pl: c.periodLength })
              : t("Cycle from {date}, {len} days, period {pl} days", { date: fmtLong(c.start), len: c.length, pl: c.periodLength })}
            onclick={() => toggleRow(c.start)}
            onkeydown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); toggleRow(c.start); } }}>
            <rect x="0" y={y} width={RW} height={ROW} rx="10" class="hit" />
            <text x="2" y={by + 15} class="tick">{fmt(c.start)}</text>
            <g opacity={out ? 0.45 : 1}>
              <rect x={LEFT} y={by} width={hx(c.length) - LEFT} height="20" rx="10" fill="rgba(var(--wh), 0.16)" />
              <rect x={LEFT} y={by} width={Math.max(20, hx(c.periodLength) - LEFT)} height="20" rx="10" fill="var(--bloom)" />
              {#if flag}<rect x={LEFT} y={by} width={hx(c.length) - LEFT} height="20" rx="10" fill="none" stroke="var(--apricot-t)" stroke-width="1.5" stroke-dasharray="3 3" />{/if}
              </g>
            <text x={LEFT + Math.max(20, hx(c.periodLength) - LEFT) / 2} y={by + 14.5} class="plen" text-anchor="middle" opacity={out ? 0.6 : 1}>{c.periodLength}</text>
            <text x={hx(c.length) + 7} y={by + 15} class="len" class:flag fill={flag ? "var(--apricot-t)" : "var(--text)"}>{c.length}</text>
            {#if out}<text x={Math.max(LEFT + 30, hx(c.periodLength)) + 8} y={by + 15} class="left-out">{t("Left out")}</text>{/if}
          </g>
        {/each}
      </svg>
      {#if scrubbed && openInfo}
        <div class="readout" style="top: {(readTop / histH) * 100}%; --half: {rowPx / 2}px" aria-hidden="true">
          <Glass strong pad="6px 10px" radius="12px">
            <span class="r1">{t("Started {date}", { date: fmtDay(openInfo.start, { month: "short", day: "numeric", year: "numeric" }) })}</span>
            <span class="r2">{t("{len} days, {pl} period days", { len: openInfo.length, pl: openInfo.periodLength })}</span>
          </Glass>
        </div>
      {/if}
      </div>
      <div class="legend"><i style="background:var(--bloom)"></i>{t("Period days")} <i style="background:rgba(var(--wh), 0.3)"></i>{t("Cycle days")} <span class="band">{t("Shaded band is {min} to {max} days. Tap or drag across a cycle for options.", { min: NORMAL_MIN, max: NORMAL_MAX })}</span></div>
    </Glass>
    {#if openInfo}
      <Glass pad="4px 16px" class="leave">
        <label class="switch">
          <span class="txt"><span class="l">{t("Leave out of predictions")}</span><span class="h">{t("Cycle from {date}, {len} days with {pl} period days. Use this after illness or travel.", { date: fmt(openInfo.start), len: openInfo.length, pl: openInfo.periodLength })}</span></span>
          <input type="checkbox" role="switch" checked={isOut(openInfo.start)} onchange={(e) => toggleOut(openInfo.start, e.currentTarget.checked)} />
        </label>
      </Glass>
    {/if}
  </section>
  <FlowChart />
  <section class="notes"><HealthNotes /></section>
{/if}

<SymptomPatterns />
<PhaseTrends />

{#if bbtView}
  <section>
    <h2>{t("Temperature")}</h2>
    <Glass pad="14px 10px 8px">
      <svg viewBox="0 0 {B.w} {B.h}" role="img" aria-label={t("Basal body temperature from {from} to {to}. Period days are shaded pink.", { from: fmt(bbtView.first), to: fmt(bbtView.last) })}>
        {#each bbtView.bands as b}<rect x={b.x} y={B.t} width={b.w} height={B.h - B.b - B.t} fill="var(--bloom)" opacity="0.22" rx="3" />{/each}
        {#each [bbtView.lo, (bbtView.lo + bbtView.hi) / 2, bbtView.hi] as v}
          <line x1={B.l} x2={B.w - B.r} y1={bbtView.y(v)} y2={bbtView.y(v)} stroke="rgba(var(--wh), 0.1)" />
          <text x={B.l - 6} y={bbtView.y(v) + 4} class="tick" text-anchor="end">{v.toFixed(2)}</text>
        {/each}
        <path d={bbtView.path} fill="none" stroke="var(--pearl-t)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
        {#each bbtView.marks as m}
          {#if m.cover}<line x1={m.cover.x1} x2={m.cover.x2} y1={m.cover.y} y2={m.cover.y} stroke="var(--pearl-t)" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.7" />{/if}
        {/each}
        {#each bbtView.pts as p}<circle cx={p.x} cy={p.y} r="2.2" fill={p.period ? "var(--bloom)" : "var(--pearl-t)"} />{/each}
        {#each bbtView.marks as m}
          <path d="M{m.x} {m.y - 9} l6 6 l-6 6 l-6 -6 z" fill="var(--pearl-t)" stroke="var(--ink)" stroke-width="1.5" />
        {/each}
        <text x={B.l} y={B.h - 6} class="tick">{fmt(bbtView.first)}</text>
        <text x={B.w - B.r} y={B.h - 6} class="tick" text-anchor="end">{fmt(bbtView.last)}</text>
      </svg>
      <div class="legend"><i style="background:var(--bloom)"></i>{t("Period days")} <svg class="key" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0 L10 5 L5 10 L0 5 z" fill="var(--pearl-t)" /></svg>{t("Ovulation")} <svg class="key dash" viewBox="0 0 14 4" aria-hidden="true"><line x1="0" x2="14" y1="2" y2="2" stroke="var(--pearl)" stroke-width="1.5" stroke-dasharray="3 3" /></svg>{t("Coverline")} <span class="band">{t("Temperature in °C")}</span></div>
    </Glass>
    <p class="note">
      {#if latestOv}
        {latestOv.method === "temperature" ? t("Your temperature rise points to ovulation on {date}.", { date: fmt(latestOv.date) }) : t("Your positive test points to ovulation on {date}.", { date: fmt(latestOv.date) })}
      {:else}
        {t("No temperature rise found yet. It takes three high readings after six lower ones.")}
      {/if}
    </p>
  </section>
{/if}

{#if preds.length}
  <section>
    <h2>{t("Next periods")}</h2>
    <Glass pad="6px 16px">
      <ol class="preds">
        {#each preds as p, i}
          <li>
            <span class="idx">{i + 1}</span>
            <span class="range">{t("{from} to {to}", { from: fmt(p.earliest), to: fmt(p.latest) })}</span>
            <span class="likely">{t("around {date}", { date: fmt(p.start) })}</span>
          </li>
        {/each}
      </ol>
    </Glass>
    {#if allPreds.length > PRED_FEW}
      <Glass class="toggle-wrap" strong pad="0" radius="var(--r-m)">
        <button class="toggle" aria-expanded={showAll} onclick={() => (showAll = !showAll)}>{showAll ? t("Show fewer") : t("Show all {n}", { n: allPreds.length })}</button>
      </Glass>
    {/if}
    <p class="note">{t("Ranges widen further out because small differences add up.")}</p>
  </section>
{/if}

<EverythingTracked />

<style>
  header { margin: 6px 4px 18px; }
  h1 { margin: 0; font-size: 38px; font-weight: 500; line-height: 1.05; }
  .sub { margin: 6px 0 0; color: var(--text-2); font-size: 15px; }
  h2 { margin: 28px 4px 10px; font-size: 17px; font-weight: 650; letter-spacing: 0.01em; color: var(--text); }
  :global(.empty) { text-align: center; margin-top: 18px; display: grid; justify-items: center; gap: 4px; }
  :global(.empty) h2 { font-family: var(--font-display); font-size: 28px; font-weight: 500; margin: 14px 0 6px; }
  :global(.empty) p { margin: 0 0 18px; color: var(--text-2); max-width: 30ch; }
  .orb { width: 84px; height: 84px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, var(--bloom-soft), var(--bloom) 45%, var(--iris)); filter: blur(0.5px); box-shadow: 0 0 60px -6px var(--bloom); opacity: 0.9; }
  .primary { min-height: 48px; padding: 0 26px; border-radius: 999px; border: 0; cursor: pointer; font-weight: 600; background: var(--bloom); color: var(--on-fill); }
  .primary:active { transform: scale(0.97); }
  .cards { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: stretch; }
  .cards :global(.card) { margin: 0; }
  :global(.card) { display: flex; flex-direction: column; justify-content: space-between; gap: 6px; min-height: 0; overflow: hidden; }
  :global(.card)::after { content: ""; position: absolute; left: 16px; bottom: 0; width: 24px; height: 3px; border-radius: 3px; background: var(--c); }
  .lbl { color: var(--text-2); font-size: 13.5px; font-weight: 550; white-space: nowrap; }
  .num { font-size: 46px; letter-spacing: -0.04em; line-height: 1.05; font-weight: 300; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .num small { font-family: var(--font-ui); font-size: 15px; color: var(--text-3); margin-left: 5px; letter-spacing: 0; }
  .explain { margin: 12px 4px 0; color: var(--text-2); font-size: 14.5px; }
  svg { display: block; width: 100%; height: auto; overflow: visible; }
  .tick { fill: var(--text-3); font-size: 10.5px; font-family: var(--font-ui); }
  .len { font-size: 13px; font-weight: 650; font-family: var(--font-ui); font-variant-numeric: tabular-nums; }
  .plen { font-size: 12px; font-weight: 650; fill: var(--on-fill); pointer-events: none; }
  .legend { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; margin: 8px 8px 2px; font-size: 12.5px; color: var(--text-2); }
  .legend i { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
  .legend i + i, .legend .band { margin-left: 6px; }
  .band { color: var(--text-3); }
  .legend .band { flex-basis: 100%; margin-left: 0; }
  .note { margin: 10px 4px 0; font-size: 14px; color: var(--text-2); }
  section :global(.toggle-wrap) { margin-top: 12px; }
  .toggle { display: block; width: 100%; height: 44px; border: 0; background: none; border-radius: var(--r-m); cursor: pointer; font-weight: 600; font-size: 15px; color: var(--text); }
  .toggle:active { transform: scale(0.98); }
  .preds { list-style: none; margin: 0; padding: 0; }
  .preds li { display: grid; grid-template-columns: 26px 1fr auto; align-items: baseline; gap: 8px; padding: 12px 0; border-top: 1px solid rgba(var(--wh), 0.07); }
  .preds li:first-child { border-top: 0; }
  .idx { color: var(--text-3); font-size: 13px; font-variant-numeric: tabular-nums; }
  .range { font-weight: 600; font-variant-numeric: tabular-nums; }
  .likely { color: var(--text-3); font-size: 13px; }
  .peri { margin: 18px 0; }
  .notes { margin-top: 24px; }
  .chart { position: relative; }
  .histsvg { touch-action: pan-y; user-select: none; -webkit-user-select: none; }
  .readout { position: absolute; right: 4px; transform: translateY(calc(-50% + var(--half, 21px))); pointer-events: none; z-index: 2; }
  .readout :global(.glass) { display: grid; gap: 1px; }
  .r1 { font-size: 12.5px; font-weight: 650; }
  .r2 { font-size: 12px; color: var(--text-2); font-variant-numeric: tabular-nums; }
  .hrow { cursor: pointer; outline: none; }
  .hrow .hit { fill: transparent; }
  .hrow.open .hit { fill: rgba(var(--wh), 0.06); stroke: rgba(var(--wh), 0.35); stroke-width: 1; }
  .hrow:hover .hit { fill: rgba(var(--wh), 0.05); }
  .hrow:focus-visible .hit { stroke: var(--iris-t); stroke-width: 2; }
  .left-out { fill: var(--text-2); font-size: 11.5px; font-family: var(--font-ui); font-weight: 550; }
  .key { display: inline-block; width: 11px; height: 11px; margin-left: 6px; }
  .key.dash { width: 16px; height: 4px; }
  section :global(.leave) { margin-top: 10px; }
  .switch { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 52px; cursor: pointer; }
  .switch .txt { display: grid; gap: 2px; }
  .switch .l { font-weight: 600; }
  .switch .h { font-size: 13px; color: var(--text-2); }
  .switch input { appearance: none; -webkit-appearance: none; flex: none; width: 52px; height: 32px; border-radius: 999px; background: rgba(var(--wh), 0.18); position: relative; cursor: pointer; transition: background 0.2s; }
  .switch input::after { content: ""; position: absolute; top: 3px; left: 3px; width: 26px; height: 26px; border-radius: 50%; background: #fff; box-shadow: var(--knob-shadow); transition: transform 0.2s; }
  .switch input:checked { background: var(--iris); }
  .switch input:checked::after { transform: translateX(20px); }
  @media (prefers-reduced-motion: reduce) { .switch input, .switch input::after { transition: none; } }
</style>
