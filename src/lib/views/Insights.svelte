<script lang="ts">
  import { app } from "../state/app.svelte";
  import Glass from "../ui/Glass.svelte";
  import PeriCard from "../modes/PeriCard.svelte";
  import { PHASE_COLOR } from "../ui/phase";
  import { tagLabel } from "../core/tags";
  import { diffDays, addDays } from "../core/dates";
  import type { Phase } from "../core/cycles";
  import {
    summarize, isOutsideNormal, periodsMissing, variationSentence, symptomPattern, bbtSeries, scale,
    NORMAL_MIN, NORMAL_MAX, GRID_DAYS, BBT_MIN_POINTS,
  } from "../insights/calc";

  const entries = $derived(Object.values(app.days));
  const kept = $derived(app.cycles.filter((c) => !app.excludedCycles.includes(c.start)));
  const summary = $derived(summarize(kept.length ? kept : app.cycles));
  const missing = $derived(periodsMissing(app.periods.length));
  const outside = $derived(app.cycles.filter((c) => isOutsideNormal(c.length)));

  const fmt = (d: string) => new Date(d + "T12:00").toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const fmtLong = (d: string) => new Date(d + "T12:00").toLocaleDateString(undefined, { month: "short", day: "numeric", year: "2-digit" });

  /* Cycle history */
  const HIST_MAX = 12;
  const hist = $derived(app.cycles.slice(-HIST_MAX).reverse());
  const RW = 360, ROW = 44, LEFT = 52, RIGHT = 34, TOP = 18;
  const histMax = $derived(Math.max(NORMAL_MAX + 3, ...hist.map((c) => c.length)));
  const hx = $derived(scale(0, histMax, LEFT, RW - RIGHT));
  const histH = $derived(TOP - 8 + hist.length * ROW + 4);

  let openCycle = $state<string | null>(null);
  const openInfo = $derived(hist.find((c) => c.start === openCycle) ?? null);
  const isOut = (start: string) => app.excludedCycles.includes(start);
  function toggleOut(start: string, out: boolean) {
    const cur = app.excludedCycles;
    app.setExtra("excludedCycles", out ? [...new Set([...cur, start])] : cur.filter((s) => s !== start));
  }

  /* Symptoms */
  const medianDay = (perDay: number[]) => {
    const total = perDay.reduce((a, b) => a + b, 0);
    if (!total) return Infinity;
    let acc = 0;
    for (let i = 0; i < perDay.length; i++) { acc += perDay[i]; if (acc * 2 >= total) return i + 1; }
    return Infinity;
  };
  const rows = $derived(
    symptomPattern(entries, app.periods, (d) => app.info(d).phase)
      .map((r) => ({ r, m: medianDay(r.perDay) }))
      .sort((a, b) => a.m - b.m || b.r.count - a.r.count || a.r.id.localeCompare(b.r.id))
      .map((x) => x.r),
  );
  let openTag = $state<string | null>(null);
  const PHASE_TEXT: Record<Phase, string> = {
    period: "your period",
    follicular: "the follicular phase",
    fertile: "the fertile window",
    ovulation: "around ovulation",
    luteal: "the luteal phase",
    late: "a late cycle",
    unknown: "an unknown phase",
  };
  const GX0 = 6, GW = 348, step = GW / GRID_DAYS;
  const gx = (day: number) => GX0 + (day - 0.5) * step;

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
  <h1 class="display">Insights</h1>
  <p class="sub">What your history says, from data on this phone only.</p>
</header>

{#if !summary}
  <Glass class="empty" pad="26px 22px">
    <div class="orb" aria-hidden="true"></div>
    <h2 class="display">{missing === 1 ? "Log one more period" : "Log " + missing + " periods"}</h2>
    <p>
      {#if app.periods.length === 0}
        Insights need two logged periods to measure one full cycle. Start with your latest one, then add the one before it.
      {:else}
        You have logged 1 period. One more gives you your first full cycle, and with it your averages and a chart.
      {/if}
    </p>
    <button class="primary" onclick={() => (app.editing = app.today)}>Log a period day</button>
  </Glass>
{:else}
  <section class="cards" aria-label="Summary">
    <Glass class="card" pad="16px 16px 14px" style="--c: var(--iris)">
      <span class="lbl">Average cycle</span>
      <span class="num display">{summary.cycleLength}<small>days</small></span>
    </Glass>
    <Glass class="card" pad="16px 16px 14px" style="--c: var(--bloom)">
      <span class="lbl">Average period</span>
      <span class="num display">{summary.periodLength}<small>days</small></span>
    </Glass>
    <Glass class="card" pad="16px 16px 14px" style="--c: var(--mint)">
      <span class="lbl">Variation</span>
      <span class="num display">±{summary.variation}<small>days</small></span>
    </Glass>
    <Glass class="card" pad="16px 16px 14px" style="--c: var(--apricot)">
      <span class="lbl">Cycles counted</span>
      <span class="num display">{summary.count}</span>
    </Glass>
  </section>
  <p class="explain">{variationSentence(summary.variation)}</p>
  {#if app.settings.mode === "perimenopause"}<div class="peri"><PeriCard /></div>{/if}

  <section>
    <h2>Cycle history</h2>
    <Glass pad="14px 10px 10px">
      <svg viewBox="0 0 {RW} {histH}" role="img" aria-label="Bar chart of your last {hist.length} cycles. Each bar shows cycle length with the period part in pink.">
        <rect x={hx(NORMAL_MIN)} y={TOP - 8} width={hx(NORMAL_MAX) - hx(NORMAL_MIN)} height={hist.length * ROW} rx="8" fill="rgba(255,255,255,0.05)" />
        <text x={hx(NORMAL_MIN)} y="9" class="tick" text-anchor="middle">{NORMAL_MIN}</text>
        <text x={hx(NORMAL_MAX)} y="9" class="tick" text-anchor="middle">{NORMAL_MAX}</text>
        {#each hist as c, i}
          {@const y = TOP - 8 + i * ROW}
          {@const flag = isOutsideNormal(c.length)}
          {@const by = y + 12}
          {@const out = isOut(c.start)}
          <g class="hrow" class:out class:open={openCycle === c.start} role="button" tabindex="0" aria-expanded={openCycle === c.start}
            aria-label="Cycle from {fmtLong(c.start)}, {c.length} days{out ? ', left out of predictions' : ''}"
            onclick={() => (openCycle = openCycle === c.start ? null : c.start)}
            onkeydown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openCycle = openCycle === c.start ? null : c.start; } }}>
            <rect x="0" y={y} width={RW} height={ROW} rx="10" class="hit" />
            <text x="2" y={by + 15} class="tick">{fmt(c.start)}</text>
            <g opacity={out ? 0.45 : 1}>
              <rect x={LEFT} y={by} width={hx(c.length) - LEFT} height="20" rx="10" fill="rgba(255,255,255,0.16)" />
              <rect x={LEFT} y={by} width={Math.max(20, hx(c.periodLength) - LEFT)} height="20" rx="10" fill="var(--bloom)" />
              {#if flag}<rect x={LEFT} y={by} width={hx(c.length) - LEFT} height="20" rx="10" fill="none" stroke="var(--apricot)" stroke-width="1.5" stroke-dasharray="3 3" />{/if}
              </g>
            <text x={hx(c.length) + 7} y={by + 15} class="len" class:flag fill={flag ? "var(--apricot)" : "var(--text)"}>{c.length}</text>
            {#if out}<text x={Math.max(LEFT + 30, hx(c.periodLength)) + 8} y={by + 15} class="left-out">Left out</text>{/if}
          </g>
        {/each}
      </svg>
      <div class="legend"><i style="background:var(--bloom)"></i>Period <i style="background:rgba(255,255,255,0.3)"></i>Rest of cycle <span class="band">Shaded band is 21 to 35 days. Tap a cycle for options.</span></div>
    </Glass>
    {#if openInfo}
      <Glass pad="4px 16px" class="leave">
        <label class="switch">
          <span class="txt"><span class="l">Leave out of predictions</span><span class="h">Cycle from {fmt(openInfo.start)}, {openInfo.length} days. Use this after illness or travel.</span></span>
          <input type="checkbox" role="switch" checked={isOut(openInfo.start)} onchange={(e) => toggleOut(openInfo.start, e.currentTarget.checked)} />
        </label>
      </Glass>
    {/if}
    {#if outside.length}
      <p class="note flagged">
        {outside.length === 1 ? "One cycle was" : outside.length + " cycles were"} shorter than 21 or longer than 35 days. Talk to a doctor if this keeps happening or worries you.
      </p>
    {/if}
  </section>
{/if}

{#if rows.length}
  <section>
    <h2>Symptom patterns</h2>
    <Glass pad="10px 8px 6px">
      <svg viewBox="0 0 360 20" class="axis" aria-hidden="true">
        {#each [1, 7, 14, 21, 28] as d}<text x={gx(d)} y="14" class="tick" text-anchor="middle">{d}</text>{/each}
      </svg>
      <p class="axislbl">Cycle day</p>
      {#each rows as r}
        {@const color = r.topPhase ? PHASE_COLOR[r.topPhase] : "var(--iris)"}
        {@const mx = Math.max(...r.perDay, 1)}
        <button class="trow" aria-expanded={openTag === r.id} onclick={() => (openTag = openTag === r.id ? null : r.id)}>
          <span class="tname"><i style="background:{color}"></i>{tagLabel(r.id, app.customTags)}</span>
          <svg viewBox="0 0 360 18" aria-hidden="true">
            {#each r.perDay as n, i}
              {#if n > 0}
                <circle cx={gx(i + 1)} cy="9" r={3 + (3 * n) / mx} fill={color} opacity={0.45 + 0.55 * (n / mx)} />
              {:else}
                <circle cx={gx(i + 1)} cy="9" r="1.2" fill="rgba(255,255,255,0.18)" />
              {/if}
            {/each}
          </svg>
          {#if openTag === r.id}
            <span class="detail">Logged {r.count} {r.count === 1 ? "time" : "times"}.{#if r.topPhase}{" "}Most often in {PHASE_TEXT[r.topPhase]}.{/if}</span>
          {/if}
        </button>
      {/each}
    </Glass>
  </section>
{/if}

{#if bbtView}
  <section>
    <h2>Temperature</h2>
    <Glass pad="14px 10px 8px">
      <svg viewBox="0 0 {B.w} {B.h}" role="img" aria-label="Basal body temperature from {bbtView.first} to {bbtView.last}. Period days are shaded pink.">
        {#each bbtView.bands as b}<rect x={b.x} y={B.t} width={b.w} height={B.h - B.b - B.t} fill="var(--bloom)" opacity="0.22" rx="3" />{/each}
        {#each [bbtView.lo, (bbtView.lo + bbtView.hi) / 2, bbtView.hi] as v}
          <line x1={B.l} x2={B.w - B.r} y1={bbtView.y(v)} y2={bbtView.y(v)} stroke="rgba(255,255,255,0.1)" />
          <text x={B.l - 6} y={bbtView.y(v) + 4} class="tick" text-anchor="end">{v.toFixed(2)}</text>
        {/each}
        <path d={bbtView.path} fill="none" stroke="var(--pearl)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" />
        {#each bbtView.marks as m}
          {#if m.cover}<line x1={m.cover.x1} x2={m.cover.x2} y1={m.cover.y} y2={m.cover.y} stroke="var(--pearl)" stroke-width="1.2" stroke-dasharray="4 4" opacity="0.7" />{/if}
        {/each}
        {#each bbtView.pts as p}<circle cx={p.x} cy={p.y} r="2.2" fill={p.period ? "var(--bloom)" : "var(--pearl)"} />{/each}
        {#each bbtView.marks as m}
          <path d="M{m.x} {m.y - 9} l6 6 l-6 6 l-6 -6 z" fill="var(--pearl)" stroke="var(--ink)" stroke-width="1.5" />
        {/each}
        <text x={B.l} y={B.h - 6} class="tick">{fmt(bbtView.first)}</text>
        <text x={B.w - B.r} y={B.h - 6} class="tick" text-anchor="end">{fmt(bbtView.last)}</text>
      </svg>
      <div class="legend"><i style="background:var(--bloom)"></i>Period days <svg class="key" viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0 L10 5 L5 10 L0 5 z" fill="var(--pearl)" /></svg>Ovulation <svg class="key dash" viewBox="0 0 14 4" aria-hidden="true"><line x1="0" x2="14" y1="2" y2="2" stroke="var(--pearl)" stroke-width="1.5" stroke-dasharray="3 3" /></svg>Coverline <span class="band">Temperature in °C</span></div>
    </Glass>
    <p class="note">
      {#if latestOv}
        {latestOv.method === "temperature" ? "Your temperature rise points to ovulation on " : "Your positive test points to ovulation on "}{fmt(latestOv.date)}.
      {:else}
        No temperature rise found yet. It takes three high readings after six lower ones.
      {/if}
    </p>
  </section>
{/if}

{#if preds.length}
  <section>
    <h2>Next periods</h2>
    <Glass pad="6px 16px">
      <ol class="preds">
        {#each preds as p, i}
          <li>
            <span class="idx">{i + 1}</span>
            <span class="range">{fmt(p.earliest)} to {fmt(p.latest)}</span>
            <span class="likely">around {fmt(p.start)}</span>
          </li>
        {/each}
      </ol>
    </Glass>
    {#if allPreds.length > PRED_FEW}
      <Glass class="toggle-wrap" strong pad="0" radius="var(--r-m)">
        <button class="toggle" aria-expanded={showAll} onclick={() => (showAll = !showAll)}>{showAll ? "Show fewer" : "Show all " + allPreds.length}</button>
      </Glass>
    {/if}
    <p class="note">Ranges widen further out because small differences add up.</p>
  </section>
{/if}

<style>
  header { margin: 6px 4px 18px; }
  h1 { margin: 0; font-size: 38px; font-weight: 500; line-height: 1.05; }
  .sub { margin: 6px 0 0; color: var(--text-2); font-size: 15px; }
  h2 { margin: 28px 4px 10px; font-size: 17px; font-weight: 650; letter-spacing: 0.01em; color: var(--text); }
  :global(.empty) { text-align: center; margin-top: 18px; display: grid; justify-items: center; gap: 4px; }
  :global(.empty) h2 { font-family: var(--font-display); font-size: 28px; font-weight: 500; margin: 14px 0 6px; }
  :global(.empty) p { margin: 0 0 18px; color: var(--text-2); max-width: 30ch; }
  .orb { width: 84px; height: 84px; border-radius: 50%; background: radial-gradient(circle at 35% 30%, var(--bloom-soft), var(--bloom) 45%, var(--iris)); filter: blur(0.5px); box-shadow: 0 0 60px -6px var(--bloom); opacity: 0.9; }
  .primary { min-height: 48px; padding: 0 26px; border-radius: 999px; border: 0; cursor: pointer; font-weight: 600; background: var(--bloom); color: var(--ink); }
  .primary:active { transform: scale(0.97); }
  .cards { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; align-items: stretch; }
  .cards :global(.card) { margin: 0; }
  :global(.card) { display: flex; flex-direction: column; justify-content: space-between; gap: 6px; min-height: 112px; overflow: hidden; }
  :global(.card)::after { content: ""; position: absolute; left: 16px; bottom: 0; width: 24px; height: 3px; border-radius: 3px; background: var(--c); }
  .lbl { color: var(--text-2); font-size: 13.5px; font-weight: 550; white-space: nowrap; }
  .num { font-size: 34px; line-height: 1.05; font-weight: 300; white-space: nowrap; font-variant-numeric: tabular-nums; }
  .num small { font-family: var(--font-ui); font-size: 13px; color: var(--text-3); margin-left: 5px; letter-spacing: 0; }
  .explain { margin: 12px 4px 0; color: var(--text-2); font-size: 14.5px; }
  svg { display: block; width: 100%; height: auto; overflow: visible; }
  .tick { fill: var(--text-3); font-size: 10.5px; font-family: var(--font-ui); }
  .len { font-size: 13px; font-weight: 650; font-family: var(--font-ui); font-variant-numeric: tabular-nums; }
  .legend { display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; margin: 8px 8px 2px; font-size: 12.5px; color: var(--text-2); }
  .legend i { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
  .legend i + i, .legend .band { margin-left: 6px; }
  .band { color: var(--text-3); }
  .note { margin: 10px 4px 0; font-size: 14px; color: var(--text-2); }
  .note.flagged { color: var(--apricot); }
  .axis { height: 20px; }
  .axis .tick { fill: var(--text-2); font-size: 11px; }
  section :global(.toggle-wrap) { margin-top: 12px; }
  .toggle { display: block; width: 100%; height: 44px; border: 0; background: none; border-radius: var(--r-m); cursor: pointer; font-weight: 600; font-size: 15px; color: var(--text); }
  .toggle:active { transform: scale(0.98); }
  .axislbl { margin: -4px 0 4px; text-align: center; font-size: 11.5px; color: var(--text-3); }
  .trow { display: block; width: 100%; min-height: 44px; padding: 6px 4px 4px; background: none; border: 0; border-top: 1px solid rgba(255,255,255,0.07); text-align: left; cursor: pointer; }
  .trow:first-of-type { border-top: 0; }
  .tname { display: flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 580; margin: 0 2px 2px; }
  .tname i { width: 8px; height: 8px; border-radius: 50%; }
  .detail { display: block; margin: 4px 2px 4px; font-size: 13.5px; color: var(--text-2); }
  .preds { list-style: none; margin: 0; padding: 0; }
  .preds li { display: grid; grid-template-columns: 26px 1fr auto; align-items: baseline; gap: 8px; padding: 12px 0; border-top: 1px solid rgba(255,255,255,0.07); }
  .preds li:first-child { border-top: 0; }
  .idx { color: var(--text-3); font-size: 13px; font-variant-numeric: tabular-nums; }
  .range { font-weight: 600; font-variant-numeric: tabular-nums; }
  .likely { color: var(--text-3); font-size: 13px; }
  .peri { margin: 18px 0; }
  .hrow { cursor: pointer; outline: none; }
  .hrow .hit { fill: transparent; }
  .hrow.open .hit { fill: rgba(255,255,255,0.06); stroke: rgba(255,255,255,0.35); stroke-width: 1; }
  .hrow:hover .hit { fill: rgba(255,255,255,0.05); }
  .hrow:focus-visible .hit { stroke: var(--iris); stroke-width: 2; }
  .left-out { fill: var(--text-2); font-size: 11.5px; font-family: var(--font-ui); font-weight: 550; }
  .key { display: inline-block; width: 11px; height: 11px; margin-left: 6px; }
  .key.dash { width: 16px; height: 4px; }
  section :global(.leave) { margin-top: 10px; }
  .switch { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 52px; cursor: pointer; }
  .switch .txt { display: grid; gap: 2px; }
  .switch .l { font-weight: 600; }
  .switch .h { font-size: 13px; color: var(--text-2); }
  .switch input { appearance: none; -webkit-appearance: none; flex: none; width: 52px; height: 32px; border-radius: 999px; background: rgba(255,255,255,0.18); position: relative; cursor: pointer; transition: background 0.2s; }
  .switch input::after { content: ""; position: absolute; top: 3px; left: 3px; width: 26px; height: 26px; border-radius: 50%; background: #fff; transition: transform 0.2s; }
  .switch input:checked { background: var(--iris); }
  .switch input:checked::after { transform: translateX(20px); }
  @media (prefers-reduced-motion: reduce) { .switch input, .switch input::after { transition: none; } }
</style>
