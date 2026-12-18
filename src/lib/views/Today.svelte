<script lang="ts">
  import { app } from "../state/app.svelte";
  import { t, fmtDay } from "../i18n/index.svelte";
  import { addDays, diffDays, type ISODate } from "../core/dates";
  import { daycardswipe } from "../gestures/daycardswipeAction";
  import { canStepDay } from "../gestures/daycardswipe";
  import { tagLabel, isScaled } from "../core/tags";
  import CycleRing from "../ui/CycleRing.svelte";
  import Glass from "../ui/Glass.svelte";
  import { PHASE_COLOR, PHASE_LABEL } from "../ui/phase";
  import PillCard from "../pill/PillCard.svelte";
  import ContraceptionCard from "../contraception/ContraceptionCard.svelte";
  import ForecastCard from "../forecast/ForecastCard.svelte";
  import ConceiveCard from "../modes/ConceiveCard.svelte";
  import PregnancyCard from "../modes/PregnancyCard.svelte";
  import { forecast, forecastLabel } from "../forecast/forecast";
  import { chanceOf, chanceWord, periodLine } from "../home/lines";
  import PhaseExplainer from "../phases/PhaseExplainer.svelte";
  import { explainerFor } from "../phases/explain";

  /** The day the screen shows. It starts at today. */
  let selected = $state<ISODate>(app.today);
  let stripStart = $state<ISODate>(addDays(app.today, -3));

  const week = $derived(Array.from({ length: 7 }, (_, i) => addDays(stripStart, i)));
  /** True while the phase explainer sheet is open. */
  let explaining = $state(false);
  const pregnant = $derived(app.settings.mode === "pregnancy" && !!app.extra("pregnancy"));
  const isToday = $derived(selected === app.today);
  const future = $derived(selected > app.today);
  const info = $derived(app.info(selected));
  const entry = $derived(app.days[selected]);
  const wd = (d: string) => fmtDay(d, { weekday: "narrow" });
  const longDate = (d: string) => fmtDay(d, { weekday: "long", day: "numeric", month: "long" });
  const flowLabel = (f: string) => ({ spotting: t("Spotting flow"), light: t("Light flow"), medium: t("Medium flow"), heavy: t("Heavy flow") })[f] ?? f;
  const hasLog = (d: string) => { const e = app.days[d]; return !!e && (e.tags.length > 0 || !!e.note); };

  function select(d: ISODate) {
    selected = d;
    // Keep the strip on whole weeks and move it when the day leaves the view.
    while (d < stripStart) stripStart = addDays(stripStart, -7);
    while (d >= addDays(stripStart, 7)) stripStart = addDays(stripStart, 7);
  }

  // Week strip. A tap selects. A tap on the selected day opens the log sheet. A horizontal swipe moves one week.
  let swipeX = 0, swipeY = 0, swiped = false;
  let slide = $state<"" | "next" | "prev">("");
  function stripDown(e: PointerEvent) { swipeX = e.clientX; swipeY = e.clientY; swiped = false; }
  function stripUp(e: PointerEvent) {
    const dx = e.clientX - swipeX, dy = e.clientY - swipeY;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    swiped = true;
    slide = dx < 0 ? "next" : "prev";
    stripStart = addDays(stripStart, dx < 0 ? 7 : -7);
  }
  function pickDay(d: ISODate) {
    if (swiped) { swiped = false; return; }
    if (d === selected) app.editing = d;
    else select(d);
  }

  // Day card swipe. It uses the ring limits, cycle day 1 to the cycle length.
  const cycleDayNow = $derived(app.todayInfo.cycleDay ?? 0);
  const cycleLen = $derived(Math.max(app.stats.cycleLength, cycleDayNow));
  const selectedDay = $derived(cycleDayNow ? diffDays(addDays(app.today, 1 - cycleDayNow), selected) + 1 : 0);
  const swipeOpts = $derived({
    enabled: !pregnant && cycleDayNow > 0,
    can: (d: 1 | -1) => canStepDay(d, selectedDay, cycleLen),
    onstep: (d: 1 | -1) => select(addDays(selected, d)),
  });

  // Symptoms that recur on this cycle day, for a future day. The forecast reads the day as today plus one.
  const likely = $derived.by(() => {
    if (!future || pregnant || !info.cycleDay) return null;
    const cur = app.periods[app.periods.length - 1]?.start;
    if (!cur) return null;
    const res = forecast(Object.values(app.days), app.periods, addDays(cur, info.cycleDay - 2), null);
    const line = res.lines[0];
    return line ? { tags: line.tags.map((id) => forecastLabel(id, app.customTags)), strong: line.strong } : null;
  });

  const shownTags = $derived(entry ? entry.tags.slice(0, 6) : []);
  const moreTags = $derived(entry ? Math.max(0, entry.tags.length - shownTags.length) : 0);
  const buttonText = $derived(
    isToday ? (entry ? t("Edit today") : t("Log today")) : entry ? t("Edit day") : t("Log this day"),
  );
  const showFertility = $derived(app.settings.showFertility && !pregnant && info.phase !== "unknown" && info.phase !== "late");
  const intensityWord = (n: number) => [t("Mild"), t("Moderate"), t("Severe")][n - 1] ?? "";

  const banner = $derived.by(() => {
    const d = app.todayInfo.daysUntilPeriod;
    if (d != null && d > 0 && d <= app.settings.reminderLeadDays) return { kind: "period", text: d === 1 ? t("Period may start in a day") : t("Period may start in {n} days", { n: d }) };
    const last = app.settings.lastExportAt;
    const n = app.settings.backupNudgeDays;
    if (Object.keys(app.days).length > 0 && (!last || Date.now() - last > n * 86_400_000)) return { kind: "backup", text: t("Save a backup in You") };
    return null;
  });
</script>

<header>
  <span class="date">{longDate(selected)}</span>
  {#if !isToday}
    <button class="back" onclick={() => select(app.today)}>{t("Back to today")}</button>
  {/if}
</header>

<div class="strip" role="group" aria-label={t("Choose a day")} onpointerdown={stripDown} onpointerup={stripUp}>
  {#key stripStart}
    <div class="week {slide}">
      {#each week as d (d)}
        {@const i = app.info(d)}
        <button class="dot" class:today={d === app.today} class:sel={d === selected} aria-pressed={d === selected} onclick={() => pickDay(d)} aria-label={d === selected ? t("Log {date}", { date: longDate(d) }) : t("Show {date}", { date: longDate(d) })}>
          <span class="wd">{wd(d)}</span>
          <span class="n" style:--c={pregnant ? "var(--text-3)" : PHASE_COLOR[i.phase]} class:pred={!pregnant && i.predicted && i.phase === "period"} class:period={!pregnant && i.phase === "period" && !i.predicted}>{+d.slice(8)}</span>
          <span class="mark" class:on={hasLog(d)}></span>
        </button>
      {/each}
    </div>
  {/key}
</div>

{#if pregnant}
  <section class="hero preg"><PregnancyCard /></section>
{:else}
  <section class="hero">
    <CycleRing {selected} onselect={select} onexplain={() => (explaining = true)} />
  </section>
{/if}

<div class="swipe" use:daycardswipe={swipeOpts}>
<Glass class="daycard" pad="14px 16px">
  <div class="slide" data-swipe-content>
  {#if future}
    {#if pregnant}
      <p class="empty">{longDate(selected)}</p>
    {:else}
      <div class="row">
        <span class="ph"><i style:background={PHASE_COLOR[info.phase]} style:color={PHASE_COLOR[info.phase]}></i>{PHASE_LABEL[info.phase]}</span>
        <span class="aside">{periodLine(info)}</span>
      </div>
      {#if explainerFor(info.phase)}<button class="about" onclick={() => (explaining = true)} aria-haspopup="dialog">{t("About this phase")}</button>{/if}
      {#if showFertility}
        <div class="row"><span class="k">{t("Fertility chance")}</span><span class="v">{chanceWord(chanceOf(info.phase))}</span></div>
      {/if}
      {#if likely}
        <div class="chips">
          <span class="k">{likely.strong ? t("Likely symptoms") : t("Possible symptoms")}</span>
          {#each likely.tags as label}<span class="chip">{label}</span>{/each}
        </div>
      {/if}
    {/if}
  {:else}
    {#if entry && (entry.flow || entry.tags.length || entry.note)}
      <div class="chips">
        {#if entry.flow}<span class="chip flow">{flowLabel(entry.flow)}</span>{/if}
        {#each shownTags as tag}
          {@const n = entry.intensity?.[tag]}
          <span class="chip" aria-label={n && isScaled(tag, app.customTags) ? `${tagLabel(tag, app.customTags)}, ${intensityWord(n)}` : undefined}>
            {tagLabel(tag, app.customTags)}
            {#if n && isScaled(tag, app.customTags)}<span class="lv" aria-hidden="true">{#each [1, 2, 3] as k}<i class:on={k <= n}></i>{/each}</span>{/if}
          </span>
        {/each}
        {#if moreTags}<span class="chip more">+{moreTags}</span>{/if}
      </div>
      {#if entry.note}<p class="note">{entry.note}</p>{/if}
    {:else}
      <p class="empty">{t("Nothing logged")}</p>
    {/if}
    {#if !pregnant && explainerFor(info.phase)}<button class="about" onclick={() => (explaining = true)} aria-haspopup="dialog">{t("About this phase")}</button>{/if}
    <button class="log" onclick={() => (app.editing = selected)}>{buttonText}</button>
  {/if}
  </div>
</Glass>
</div>

{#if explaining && !pregnant}<PhaseExplainer phase={info.phase} onclose={() => (explaining = false)} />{/if}

{#if banner}
  <button class="nudge" class:period={banner.kind === "period"} onclick={() => banner.kind === "backup" ? app.openYou("backup") : (app.editing = app.today)}><i></i>{banner.text}</button>
{/if}

<div class="cards">
  {#if app.settings.mode === "conceive"}<ConceiveCard />{/if}
  <ForecastCard />
  <PillCard />
  <ContraceptionCard />
</div>

<style>
  header { display: flex; align-items: center; justify-content: space-between; gap: 10px; height: 36px; margin-bottom: 8px; }
  .date { color: var(--text-2); font-size: 15px; font-weight: 520; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .back {
    flex: none; min-height: 36px; padding: 0 14px; border-radius: 999px; cursor: pointer; font-size: 13px; font-weight: 600;
    border: 1px solid var(--glass-edge); background: var(--glass-fill-strong); color: var(--text);
    -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px);
  }
  .back:active { transform: scale(0.97); }
  .strip { margin-bottom: 8px; touch-action: pan-y; overflow: hidden; }
  .week { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; }
  @media (prefers-reduced-motion: no-preference) {
    .week.next { animation: from-right 200ms ease-out; }
    .week.prev { animation: from-left 200ms ease-out; }
    @keyframes from-right { from { opacity: 0; transform: translateX(24px); } }
    @keyframes from-left { from { opacity: 0; transform: translateX(-24px); } }
  }
  .dot { display: grid; justify-items: center; gap: 6px; background: none; border: 0; padding: 0 0 2px; min-height: 44px; cursor: pointer; }
  .wd { font-size: 12px; color: var(--text-3); font-weight: 600; }
  .n {
    width: 36px; height: 36px; display: grid; place-items: center; border-radius: 50%;
    font-variant-numeric: tabular-nums; font-weight: 600; font-size: 15px;
    border: 1.5px solid color-mix(in oklab, var(--c) 40%, transparent);
  }
  .n.period { background: var(--c); border-color: transparent; color: #2a0612; }
  .n.pred { border: 1.5px dashed var(--bloom); background: none; color: var(--text); }
  .today .n { box-shadow: 0 0 0 2px var(--ink), 0 0 0 3.5px rgba(255,255,255,0.45); }
  .sel .n { box-shadow: 0 0 0 3px var(--ink), 0 0 0 5px rgba(255,255,255,0.9); }
  .sel .wd { color: var(--text); }
  .mark { width: 4px; height: 4px; border-radius: 50%; background: transparent; }
  .mark.on { background: var(--text-2); }
  .hero { margin: 0 0 12px; }
  .hero.preg { margin-top: 8px; }
  .swipe { touch-action: pan-y; }
  :global(.daycard) { margin-bottom: 14px; }
  .slide { display: grid; gap: 8px; will-change: transform; }
  .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 14px; min-height: 24px; }
  .ph { display: inline-flex; align-items: center; gap: 8px; font-weight: 600; }
  .ph i { flex: none; width: 8px; height: 8px; border-radius: 50%; box-shadow: 0 0 8px currentColor; }
  .aside, .k { color: var(--text-2); }
  .v { font-weight: 600; }
  .empty { margin: 0; color: var(--text-3); font-size: 14px; }
  .chips { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; }
  .chips .k { font-size: 13px; flex-basis: 100%; }
  .chip { display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px; border-radius: 999px; background: rgba(255,255,255,0.1); font-size: 13px; }
  .chip.flow { background: var(--bloom); color: #2a0612; font-weight: 600; }
  .chip.more { color: var(--text-2); }
  .lv { display: inline-flex; gap: 2px; }
  .lv i { width: 4px; height: 4px; border-radius: 50%; background: rgba(255,255,255,0.28); }
  .lv i.on { background: var(--text); }
  .note { margin: 0; color: var(--text-2); font-size: 14px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .about { justify-self: start; min-height: 44px; margin: -6px 0; padding: 0; border: 0; background: none; color: var(--text-2); font-size: 14px; font-weight: 560; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
  .log {
    min-height: 44px; border-radius: 999px; cursor: pointer; font-weight: 650; font-size: 16px;
    border: 1px solid var(--glass-edge); background: var(--glass-fill-strong); color: var(--text);
  }
  .log:active { transform: scale(0.98); }
  .cards { display: grid; gap: 14px; margin-bottom: 14px; }
  .cards:empty { display: none; }
  .nudge {
    display: flex; align-items: center; gap: 8px; margin: 0 auto 14px; min-height: 44px; padding: 0 16px;
    border-radius: 999px; border: 1px solid var(--glass-edge); background: var(--glass-fill);
    -webkit-backdrop-filter: blur(var(--blur)); backdrop-filter: blur(var(--blur));
    font-size: 13px; color: var(--text-2); cursor: pointer;
  }
  .nudge.period i { background: var(--bloom); }
  .nudge i { width: 6px; height: 6px; border-radius: 50%; background: var(--apricot); }
</style>
