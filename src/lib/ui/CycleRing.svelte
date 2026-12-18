<!--
  The hero ring. One unit per cycle day, in one of two styles.
  "pills": a glass pill per day on a soft phase halo. Past pills are solid, future pills frosted,
  today lifts outward with a white rim, ovulation is a pearl.
  "dots": thin phase arcs outside, one dot per day inside, a trail from day 1 to today.
-->
<script lang="ts" module>
  export type RingStyle = "pills" | "dots";
</script>

<script lang="ts">
  import { app } from "../state/app.svelte";
  import { t } from "../i18n/index.svelte";
  import { LUTEAL } from "../core/cycles";
  import { PHASE_COLOR, PHASE_LABEL } from "./phase";

  const SIZE = 320, C = SIZE / 2, R = 124;

  const style = $derived((app.extra<RingStyle>("ringStyle") ?? "pills") as RingStyle);
  const info = $derived(app.todayInfo);
  const len = $derived(Math.max(app.stats.cycleLength, info.cycleDay ?? 0));
  const ov = $derived(app.stats.cycleLength - LUTEAL + 1);
  const periodLen = $derived(app.stats.periodLength);
  const fert = $derived(app.settings.showFertility);
  const today = $derived(info.cycleDay ?? 0);
  const days = $derived(Array.from({ length: len }, (_, i) => i + 1));

  type Ph = "period" | "follicular" | "fertile" | "luteal";
  function phaseOf(d: number): Ph {
    if (d <= periodLen) return "period";
    if (fert && d >= ov - 5 && d <= ov + 1) return "fertile";
    return d > ov + 1 ? "luteal" : "follicular";
  }
  const color = (d: number) => PHASE_COLOR[phaseOf(d)];
  const logged = (d: number) => {
    if (!info.cycleDay || d > today) return false;
    const date = new Date(Date.parse(app.today + "T00:00Z") - (today - d) * 86_400_000).toISOString().slice(0, 10);
    const e = app.days[date];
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
    const t = app.lastLogged;
    if (!t || t === seen) return;
    seen = t;
    pulse = false;
    const id = setTimeout(() => (pulse = true), 240);
    const off = setTimeout(() => (pulse = false), 240 + 900);
    return () => { clearTimeout(id); clearTimeout(off); };
  });
  const todayLogged = $derived(!!app.days[app.today]);

  const headline = $derived.by(() => {
    const d = info.daysUntilPeriod;
    if (info.phase === "unknown") return t("Welcome");
    if (info.phase === "period") return info.predicted ? t("Period expected") : t("Period day {n}", { n: info.cycleDay ?? 0 });
    if (info.phase === "late" || (d != null && d < 0)) {
      const n = Math.abs(d ?? 0);
      return n === 1 ? t("1 day late") : t("{n} days late", { n });
    }
    if (d === 1) return t("Period tomorrow");
    return t("Period in {n} days", { n: d ?? 0 });
  });
</script>

<div class="ring" style:--phase={PHASE_COLOR[info.phase]}>
  <svg viewBox="-14 -14 {SIZE + 28} {SIZE + 28}" role="img" aria-label={t("{phase}, cycle day {day} of about {len}", { phase: PHASE_LABEL[info.phase], day: info.cycleDay ?? t("unknown"), len })}>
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
        {@const t = d === today}
        {@const [x, y] = pt(d, t ? R + 5 : R)}
        {@const L = t ? pillL + 3 : pillL}
        {@const W = t ? pillW + 5 : pillW}
        <g transform="translate({x} {y}) rotate({deg(d) + 90})"><g class:today-pill={t} class:pulse={t && pulse}>
          {#if t}
            <rect x={-L / 2 - 2} y={-W / 2 - 2} width={L + 4} height={W + 4} rx={(W + 4) / 2} fill={color(d)} filter="url(#cr-glow)" opacity="0.9" />
            <rect x={-L / 2} y={-W / 2} width={L} height={W} rx={W / 2} fill={color(d)} stroke="#fff" stroke-width="2.2" />
            <rect x={-L / 2 + 3} y={-W / 2 + 2} width={L - 6} height={W * 0.42} rx={W * 0.21} fill="url(#cr-spec)" />
          {:else if d < today}
            <rect x={-L / 2} y={-W / 2} width={L} height={W} rx={W / 2} fill={color(d)} />
            <rect x={-L / 2 + 2.5} y={-W / 2 + 1.5} width={L - 5} height={W * 0.42} rx={W * 0.21} fill="url(#cr-spec)" />
          {:else}
            <rect x={-L / 2} y={-W / 2} width={L} height={W} rx={W / 2} fill="rgba(255,255,255,0.10)" stroke={color(d)} stroke-opacity="0.45" stroke-width="1" />
          {/if}
        </g></g>
        {#if t && todayLogged}
          {@const [dx, dy] = pt(d, R - pillW / 2 - 12)}
          <circle class="dew" class:drop={pulse} cx={dx} cy={dy} r="3.2" fill="#e3d8ff" />
        {/if}
        {#if logged(d) && !t}
          {@const [lx, ly] = pt(d, R - pillW / 2 - 9)}
          <circle cx={lx} cy={ly} r="1.9" fill="rgba(247,238,248,0.75)" />
        {/if}
      {/each}
      {#if fert && ov !== today}
        {@const [ox, oy] = pt(ov, R)}
        <circle cx={ox} cy={oy} r="13" fill="#e3d8ff" opacity="0.55" filter="url(#cr-glow)" />
        <circle cx={ox} cy={oy} r={pillW / 2 + 1} fill="url(#cr-pearl)" />
      {/if}
    {:else}
      <!-- Phase arcs -->
      <circle cx={C} cy={C} r={R + 14} fill="none" stroke="rgba(255,255,255,0.06)" stroke-width="10" />
      {#each spans as s}
        <path d={arc(s.from, s.to, R + 14, 1.6)} stroke={PHASE_COLOR[s.ph]} stroke-width="10" stroke-linecap="round" fill="none" />
      {/each}
      {#if fert}
        {@const [ox, oy] = pt(ov, R + 14)}
        <circle cx={ox} cy={oy} r="12" fill="#e3d8ff" opacity="0.6" filter="url(#cr-glow)" />
        <circle cx={ox} cy={oy} r="7.5" fill="url(#cr-pearl)" stroke="var(--ink)" stroke-width="2" />
      {/if}
      <!-- Trail and day dots -->
      {#if today > 1}<path d={arc(1, today - 0.5, R - 12)} stroke="rgba(247,238,248,0.28)" stroke-width="1.5" fill="none" />{/if}
      {#each days as d (d)}
        {@const [x, y] = pt(d, R - 12)}
        {#if d === today}
          <circle cx={x} cy={y} r="13" fill={color(d)} opacity="0.7" filter="url(#cr-glow)" />
          <circle cx={x} cy={y} r="8" fill="#fff" />
          <circle cx={x} cy={y} r="4" fill={color(d)} />
        {:else}
          <circle cx={x} cy={y} r={logged(d) ? 3.6 : 2.8} fill={d < today ? (logged(d) ? color(d) : "rgba(247,238,248,0.9)") : "rgba(247,238,248,0.28)"} />
        {/if}
      {/each}
    {/if}
  </svg>
  <div class="center">
    {#if info.cycleDay}
      <div class="day display">{info.cycleDay}</div>
      <div class="sub">{t("day of cycle")}</div>
    {/if}
  </div>
</div>
<div class="caption">
  <h1 class="display">{headline}</h1>
  <p>{info.predicted && info.phase !== "unknown" ? t("{phase}, predicted", { phase: PHASE_LABEL[info.phase] }) : PHASE_LABEL[info.phase]}</p>
</div>

<style>
  .ring { position: relative; width: min(76vw, 330px); aspect-ratio: 1; margin: 0 auto; }
  svg { width: 100%; height: 100%; overflow: visible; }
  .center { position: absolute; inset: 0; display: grid; place-content: center; text-align: center; pointer-events: none; }
  .day { font-size: clamp(80px, 24vw, 112px); line-height: 0.9; font-weight: 250; letter-spacing: -0.05em; }
  .sub { color: var(--text-2); font-size: 14px; font-weight: 500; margin-top: 8px; }
  .today-pill { transform-box: fill-box; transform-origin: center; }
  .pulse { animation: pill-pulse 420ms cubic-bezier(0.3, 1.4, 0.5, 1); }
  @keyframes pill-pulse { 50% { transform: scale(1.16); filter: drop-shadow(0 0 10px var(--phase)); } }
  .dew { filter: drop-shadow(0 0 4px #e3d8ff); }
  .dew.drop { animation: dew-in 600ms ease-out 200ms both; }
  @keyframes dew-in { from { opacity: 0; transform: translateY(-6px); } }
  .caption { text-align: center; margin-top: 18px; }
  h1 { font-size: 30px; font-weight: 600; margin: 0; letter-spacing: -0.03em; }
  p { margin: 4px 0 0; color: var(--text-2); font-weight: 450; }
</style>
