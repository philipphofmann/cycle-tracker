<!--
  The hero ring. One unit per cycle day, in one of two styles.
  "pills": a glass pill per day on a soft phase halo. Past pills are solid, future pills frosted,
  the selected day lifts outward with a white rim, ovulation is a pearl.
  "dots": thin phase arcs outside, one dot per day inside, a trail from day 1 to today.
  The user scrubs days by dragging on a band around the ring. Everything else on the page scrolls.
  Props: selected is the shown day, onselect receives the new day.
-->
<script lang="ts" module>
  export type RingStyle = "pills" | "dots";
</script>

<script lang="ts">
  import { app } from "../state/app.svelte";
  import { t, fmtDay } from "../i18n/index.svelte";
  import { LUTEAL } from "../core/cycles";
  import { addDays, type ISODate } from "../core/dates";
  import { PHASE_COLOR, PHASE_LABEL } from "./phase";
  import { dateToDay, dayToDate, inBand, pointerToDay, scrubDay, stepDay } from "../home/scrub";
  import { periodLine } from "../home/lines";
  import { explainerFor } from "../phases/explain";

  let { selected, onselect, onexplain }: { selected: ISODate; onselect: (date: ISODate) => void; onexplain?: () => void } = $props();

  const SIZE = 320, C = SIZE / 2, R = 124;
  const VIEW = SIZE + 28;
  /** Width of the band that captures the pointer, in screen pixels. */
  const BAND = 26;

  const style = $derived((app.extra<RingStyle>("ringStyle") ?? "pills") as RingStyle);
  const info = $derived(app.todayInfo);
  const len = $derived(Math.max(app.stats.cycleLength, info.cycleDay ?? 0));
  const ov = $derived(app.stats.cycleLength - LUTEAL + 1);
  const periodLen = $derived(app.stats.periodLength);
  const fert = $derived(app.settings.showFertility);
  const today = $derived(info.cycleDay ?? 0);
  const days = $derived(Array.from({ length: len }, (_, i) => i + 1));
  const cycleStart = $derived(today ? addDays(app.today, 1 - today) : null);
  const interactive = $derived(!!cycleStart);

  const selInfo = $derived(app.info(selected));
  /** Selected cycle day, or 0 when the selected date lies outside this cycle. */
  const sel = $derived.by(() => {
    if (!cycleStart) return 0;
    const n = dateToDay(cycleStart, selected);
    return n >= 1 && n <= len ? n : 0;
  });
  const future = $derived(selected > app.today);

  type Ph = "period" | "follicular" | "fertile" | "luteal";
  function phaseOf(d: number): Ph {
    if (d <= periodLen) return "period";
    if (fert && d >= ov - 5 && d <= ov + 1) return "fertile";
    return d > ov + 1 ? "luteal" : "follicular";
  }
  const color = (d: number) => PHASE_COLOR[phaseOf(d)];
  const logged = (d: number) => {
    if (!cycleStart || d > today) return false;
    const e = app.days[dayToDate(cycleStart, d)];
    // Temperature alone does not count. Daily readings would put a dot on every day.
    return !!e && (e.tags.length > 0 || !!e.note);
  };

  /** Angle in degrees of the middle of day d. Day 1 sits just right of twelve o'clock. */
  const deg = (d: number) => ((d - 0.5) / len) * 360 - 90;
  const pt = (d: number, r: number) => {
    const a = (deg(d) * Math.PI) / 180;
    return [C + r * Math.cos(a), C + r * Math.sin(a)];
  };
  function arc(from: number, to: number, r: number, padDeg = 0) {
    const a0 = (((from - 1) / len) * 360 - 90 + padDeg) * (Math.PI / 180);
    const a1 = (((to) / len) * 360 - 90 - padDeg) * (Math.PI / 180);
    const large = a1 - a0 > Math.PI ? 1 : 0;
    return `M ${C + r * Math.cos(a0)} ${C + r * Math.sin(a0)} A ${r} ${r} 0 ${large} 1 ${C + r * Math.cos(a1)} ${C + r * Math.sin(a1)}`;
  }
  const spans = $derived.by(() => {
    const out: { from: number; to: number; ph: Ph }[] = [];
    for (let d = 1; d <= len; d++) {
      const ph = phaseOf(d), last = out[out.length - 1];
      if (last && last.ph === ph) last.to = d; else out.push({ from: d, to: d, ph });
    }
    return out;
  });

  // Pill geometry: tangential rounded rectangles with a fixed gap, so days never merge.
  const step = $derived((2 * Math.PI * R) / len);
  const pillL = $derived(Math.max(6, step - Math.max(3.5, step * 0.2)));
  const pillW = $derived(Math.min(15, Math.max(9, step * 0.55)));

  // One calm pulse on today's pill after the user logs a day.
  let pulse = $state(false);
  let seen = app.lastLogged;
  $effect(() => {
    const stamp = app.lastLogged;
    if (!stamp || stamp === seen) return;
    seen = stamp;
    pulse = false;
    const id = setTimeout(() => (pulse = true), 240);
    const off = setTimeout(() => (pulse = false), 240 + 900);
    return () => { clearTimeout(id); clearTimeout(off); };
  });
  const todayLogged = $derived(!!app.days[app.today]);

  // Scrubbing. The band is the only part of the ring that takes the pointer.
  let box = $state(0);
  let dragging = $state(false);
  let focusVisible = $state(false);
  let band: HTMLDivElement | undefined = $state();
  const scale = $derived(box / VIEW);
  const bandR = $derived((style === "pills" ? R : R + 1) * scale);
  const clip = $derived.by(() => {
    if (!box) return "none";
    const c = box / 2, ro = bandR + BAND / 2, ri = Math.max(0, bandR - BAND / 2);
    const circle = (r: number) => `M ${c - r} ${c} a ${r} ${r} 0 1 0 ${2 * r} 0 a ${r} ${r} 0 1 0 ${-2 * r} 0 Z`;
    return `path(evenodd, "${circle(ro)} ${circle(ri)}")`;
  });

  function pick(day: number, buzz: boolean) {
    if (!cycleStart || day === sel) return;
    if (buzz) { try { navigator.vibrate?.(8); } catch { /* not allowed */ } }
    onselect(dayToDate(cycleStart, day));
  }
  function offset(e: PointerEvent): [number, number] {
    const r = band!.getBoundingClientRect();
    return [e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)];
  }
  function down(e: PointerEvent) {
    if (!interactive || (e.pointerType === "mouse" && e.button !== 0)) return;
    const [dx, dy] = offset(e);
    if (!inBand(dx, dy, bandR, BAND + 8)) return;
    band!.setPointerCapture(e.pointerId);
    dragging = true;
    pick(pointerToDay(dx, dy, len), true);
  }
  function move(e: PointerEvent) {
    if (!dragging) return;
    const [dx, dy] = offset(e);
    pick(scrubDay(sel || 1, pointerToDay(dx, dy, len), len), true);
  }
  function up() { dragging = false; }
  function key(e: KeyboardEvent) {
    const by: Record<string, number> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 7, PageDown: -7 };
    let next: number | null = null;
    if (e.key in by) next = stepDay(sel || 1, by[e.key], len);
    else if (e.key === "Home") next = 1;
    else if (e.key === "End") next = len;
    if (next == null) return;
    e.preventDefault();
    pick(next, false);
  }

  const valueText = $derived(
    t("{date}, cycle day {day}, {phase}", {
      date: fmtDay(selected, { weekday: "long", day: "numeric", month: "long" }),
      day: selInfo.cycleDay ?? 0,
      phase: future && selInfo.phase !== "unknown" ? t("{phase}, predicted", { phase: PHASE_LABEL[selInfo.phase] }) : PHASE_LABEL[selInfo.phase],
    }),
  );
  const line = $derived(periodLine(selInfo));
</script>

<div class="ring" style:--phase={PHASE_COLOR[selInfo.phase]} bind:clientWidth={box}>
  <svg viewBox="-14 -14 {VIEW} {VIEW}" role={interactive ? undefined : "img"} aria-hidden={interactive ? "true" : undefined} aria-label={interactive ? undefined : t("{phase}, cycle day {day} of about {len}", { phase: PHASE_LABEL[info.phase], day: info.cycleDay ?? t("unknown"), len })}>
    <defs>
      <filter id="cr-halo" filterUnits="userSpaceOnUse" x="-40" y="-40" width={SIZE + 80} height={SIZE + 80}><feGaussianBlur stdDeviation="10" /></filter>
      <filter id="cr-glow" filterUnits="userSpaceOnUse" x="-40" y="-40" width={SIZE + 80} height={SIZE + 80}><feGaussianBlur stdDeviation="6" /></filter>
      <radialGradient id="cr-pearl"><stop offset="0" stop-color="#fff" /><stop offset=".6" stop-color="#e3d8ff" /><stop offset="1" stop-color="#b9a8ff" /></radialGradient>
      <linearGradient id="cr-spec" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5" /><stop offset=".55" stop-color="#fff" stop-opacity="0" /></linearGradient>
    </defs>

    {#if style === "pills"}
      <!-- Phase halo -->
      <g filter="url(#cr-halo)" opacity="0.32">
        {#each spans as s}<path d={arc(s.from, s.to, R)} stroke={PHASE_COLOR[s.ph]} stroke-width="30" fill="none" />{/each}
      </g>
      <!-- Pills -->
      {#each days as d (d)}
        {@const isSel = d === sel}
        {@const isToday = d === today}
        {@const [x, y] = pt(d, isSel ? R + 5 : R)}
        {@const L = isSel ? pillL + 3 : pillL}
        {@const W = isSel ? pillW + 5 : pillW}
        <g transform="translate({x} {y}) rotate({deg(d) + 90})">
          {#if isSel && dragging}
            <rect class="collar" x={-L / 2 - 6} y={-W / 2 - 6} width={L + 12} height={W + 12} rx={(W + 12) / 2} fill="rgba(var(--wh), 0.18)" stroke="rgba(var(--wh), 0.5)" stroke-width="1" />
          {/if}
          <g class:today-pill={isToday} class:pulse={isToday && pulse}>
            {#if isSel}
              <rect x={-L / 2 - 2} y={-W / 2 - 2} width={L + 4} height={W + 4} rx={(W + 4) / 2} fill={color(d)} filter="url(#cr-glow)" opacity="0.9" />
              <rect x={-L / 2} y={-W / 2} width={L} height={W} rx={W / 2} fill={d > today ? "rgba(var(--wh), 0.24)" : color(d)} stroke="var(--sel-rim)" stroke-width="2.2" />
              <rect x={-L / 2 + 3} y={-W / 2 + 2} width={L - 6} height={W * 0.42} rx={W * 0.21} fill="url(#cr-spec)" />
            {:else if isToday}
              <rect x={-L / 2} y={-W / 2} width={L} height={W} rx={W / 2} fill={color(d)} stroke="rgba(var(--wh), 0.6)" stroke-width="1.3" />
              <rect x={-L / 2 + 2.5} y={-W / 2 + 1.5} width={L - 5} height={W * 0.42} rx={W * 0.21} fill="url(#cr-spec)" />
            {:else if d < today}
              <rect x={-L / 2} y={-W / 2} width={L} height={W} rx={W / 2} fill={color(d)} />
              <rect x={-L / 2 + 2.5} y={-W / 2 + 1.5} width={L - 5} height={W * 0.42} rx={W * 0.21} fill="url(#cr-spec)" />
            {:else}
              <rect x={-L / 2} y={-W / 2} width={L} height={W} rx={W / 2} fill="rgba(var(--wh), 0.10)" stroke={color(d)} stroke-opacity="0.45" stroke-width="1" />
            {/if}
          </g>
        </g>
        {#if isToday && todayLogged}
          {@const [dx, dy] = pt(d, R - pillW / 2 - 12)}
          <circle class="dew" class:drop={pulse} cx={dx} cy={dy} r="3.2" fill="var(--pearl-t)" />
        {/if}
        {#if logged(d) && !isToday}
          {@const [lx, ly] = pt(d, R - pillW / 2 - 9)}
          <circle cx={lx} cy={ly} r="1.9" fill="rgba(var(--tx-rgb), 0.75)" />
        {/if}
      {/each}
      {#if fert && ov !== today && ov !== sel}
        {@const [ox, oy] = pt(ov, R)}
        <circle cx={ox} cy={oy} r="13" fill="#e3d8ff" opacity="0.55" filter="url(#cr-glow)" />
        <circle cx={ox} cy={oy} r={pillW / 2 + 1} fill="url(#cr-pearl)" stroke="var(--pearl-line)" stroke-width="1.2" />
      {/if}
    {:else}
      <!-- Phase arcs -->
      <circle cx={C} cy={C} r={R + 14} fill="none" stroke="rgba(var(--wh), 0.06)" stroke-width="10" />
      {#each spans as s}
        <path d={arc(s.from, s.to, R + 14, 1.6)} stroke={PHASE_COLOR[s.ph]} stroke-width="10" stroke-linecap="round" fill="none" />
      {/each}
      {#if fert}
        {@const [ox, oy] = pt(ov, R + 14)}
        <circle cx={ox} cy={oy} r="12" fill="#e3d8ff" opacity="0.6" filter="url(#cr-glow)" />
        <circle cx={ox} cy={oy} r="7.5" fill="url(#cr-pearl)" stroke="var(--ink)" stroke-width="2" />
      {/if}
      <!-- Trail and day dots -->
      {#if today > 1}<path d={arc(1, today - 0.5, R - 12)} stroke="rgba(var(--tx-rgb), 0.28)" stroke-width="1.5" fill="none" />{/if}
      {#each days as d (d)}
        {@const [x, y] = pt(d, R - 12)}
        {#if d === sel}
          {#if dragging}<circle class="collar" cx={x} cy={y} r="17" fill="rgba(var(--wh), 0.13)" stroke="rgba(var(--wh), 0.4)" stroke-width="1" />{/if}
          <circle cx={x} cy={y} r="13" fill={color(d)} opacity="0.7" filter="url(#cr-glow)" />
          <circle cx={x} cy={y} r="8" fill="var(--sel-rim)" />
          <circle cx={x} cy={y} r="4" fill={color(d)} opacity={d > today ? 0.55 : 1} />
        {:else if d === today}
          <circle cx={x} cy={y} r="6.5" fill={color(d)} stroke="rgba(var(--wh), 0.7)" stroke-width="1.4" />
        {:else}
          <circle cx={x} cy={y} r={logged(d) ? 3.6 : 2.8} fill={d < today ? (logged(d) ? color(d) : "rgba(var(--tx-rgb), 0.9)") : "rgba(var(--tx-rgb), 0.28)"} />
        {/if}
      {/each}
    {/if}
    {#if focusVisible}
      <circle cx={C} cy={C} r={(style === "pills" ? R : R + 1) + BAND / 2 / scale} fill="none" stroke="var(--focus)" stroke-width="2" stroke-dasharray="3 5" opacity="0.9" />
    {/if}
  </svg>

  {#if interactive}
    <!-- Slider for keyboard and screen readers. The clip path makes only the ring band take the pointer. -->
    <div
      class="band" class:dragging bind:this={band}
      role="slider" tabindex="0"
      aria-label={t("Cycle day")} aria-orientation="horizontal"
      aria-valuemin={1} aria-valuemax={len} aria-valuenow={sel || undefined} aria-valuetext={valueText}
      style:clip-path={clip} style:-webkit-clip-path={clip}
      onpointerdown={down} onpointermove={move} onpointerup={up} onpointercancel={up} onlostpointercapture={up}
      onkeydown={key}
      onfocus={(e) => (focusVisible = e.currentTarget.matches(":focus-visible"))} onblur={() => (focusVisible = false)}
    ></div>
  {/if}

  <div class="center">
    {#if selInfo.cycleDay}
      <div class="lbl">{future ? t("Predicted") : t("Cycle day")}</div>
      <div class="day display">{selInfo.cycleDay}</div>
    {/if}
    {#if onexplain && explainerFor(selInfo.phase)}
      <button class="pill tap" onclick={onexplain} aria-haspopup="dialog" aria-label={t("About this phase, {phase}", { phase: PHASE_LABEL[selInfo.phase] })}><i style:background={PHASE_COLOR[selInfo.phase]}></i><span>{PHASE_LABEL[selInfo.phase]}</span></button>
    {:else}
      <div class="pill"><i style:background={PHASE_COLOR[selInfo.phase]}></i><span>{PHASE_LABEL[selInfo.phase]}</span></div>
    {/if}
    <div class="line">{line}</div>
  </div>
</div>

<style>
  .ring { position: relative; width: min(80vw, 320px); aspect-ratio: 1; margin: 0 auto; }
  svg { display: block; width: 100%; height: 100%; overflow: visible; }
  .band {
    position: absolute; inset: 0; touch-action: none; user-select: none; -webkit-user-select: none;
    -webkit-touch-callout: none; cursor: grab; outline: none;
  }
  .band.dragging { cursor: grabbing; }
  .center {
    position: absolute; inset: 0; margin: auto; width: min(196px, 64%); height: fit-content;
    display: grid; justify-items: center; gap: 4px; text-align: center; pointer-events: none;
    font-variant-numeric: tabular-nums;
  }
  .lbl { color: var(--text-2); font-size: 12px; font-weight: 520; }
  .day { font-size: clamp(52px, 16vw, 68px); line-height: 0.95; font-weight: 250; letter-spacing: -0.05em; margin-top: -2px; }
  .pill {
    display: inline-flex; align-items: center; gap: 6px; max-width: 100%; padding: 3px 10px; border-radius: 999px;
    background: rgba(var(--wh), 0.09); border: 1px solid rgba(var(--wh), 0.16); font-size: 12px; font-weight: 560; line-height: 1.3;
  }
  /* The button takes the pointer inside the ring center. The band keeps the ring edge. A tap here never reaches the band. */
  .pill.tap { position: relative; pointer-events: auto; cursor: pointer; color: inherit; font-family: inherit; touch-action: manipulation; }
  .pill.tap::after { content: ""; position: absolute; inset: -9px -6px; }
  .pill.tap:active { transform: scale(0.97); }
  .pill i { flex: none; width: 7px; height: 7px; border-radius: 50%; box-shadow: 0 0 6px currentColor; color: var(--phase); }
  .pill span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .line { color: var(--text-2); font-size: 13px; font-weight: 450; line-height: 1.25; }
  .today-pill { transform-box: fill-box; transform-origin: center; }
  .pulse { animation: pill-pulse 420ms cubic-bezier(0.3, 1.4, 0.5, 1); }
  @keyframes pill-pulse { 50% { transform: scale(1.16); filter: drop-shadow(0 0 10px var(--phase)); } }
  .dew { filter: drop-shadow(0 0 4px #e3d8ff); }
  .dew.drop { animation: dew-in 600ms ease-out 200ms both; }
  @keyframes dew-in { from { opacity: 0; transform: translateY(-6px); } }
  @media (prefers-reduced-motion: no-preference) {
    .collar { transform-box: fill-box; transform-origin: center; animation: collar-in 140ms ease-out; }
    @keyframes collar-in { from { opacity: 0; transform: scale(0.7); } }
  }
</style>
