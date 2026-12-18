<script lang="ts">
  import { app } from "../state/app.svelte";
  import { t, fmtDay } from "../i18n/index.svelte";
  import { addDays } from "../core/dates";
  import { tagLabel } from "../core/tags";
  import CycleRing from "../ui/CycleRing.svelte";
  import Glass from "../ui/Glass.svelte";
  import { PHASE_COLOR } from "../ui/phase";
  import PillCard from "../pill/PillCard.svelte";
  import ForecastCard from "../forecast/ForecastCard.svelte";
  import ConceiveCard from "../modes/ConceiveCard.svelte";
  import PregnancyCard from "../modes/PregnancyCard.svelte";

  const week = $derived(Array.from({ length: 7 }, (_, i) => addDays(app.today, i - 3)));
  const entry = $derived(app.days[app.today]);
  const pregnant = $derived(app.settings.mode === "pregnancy" && !!app.extra("pregnancy"));
  const wd = (d: string) => fmtDay(d, { weekday: "narrow" });
  const flowLabel = (f: string) => ({ spotting: t("Spotting flow"), light: t("Light flow"), medium: t("Medium flow"), heavy: t("Heavy flow") })[f] ?? f;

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
  <span class="date">{fmtDay(app.today, { weekday: "long", day: "numeric", month: "long" })}</span>
</header>

<div class="strip">
  {#each week as d}
    {@const i = app.info(d)}
    <button class="dot" class:today={d === app.today} onclick={() => (app.editing = d)} aria-label={t("Log {date}", { date: fmtDay(d, { weekday: "long", day: "numeric", month: "long" }) })}>
      <span class="wd">{wd(d)}</span>
      <span class="n" style:--c={pregnant ? "var(--text-3)" : PHASE_COLOR[i.phase]} class:pred={!pregnant && i.predicted && i.phase === "period"} class:period={!pregnant && i.phase === "period" && !i.predicted}>{+d.slice(8)}</span>
    </button>
  {/each}
</div>

{#if pregnant}
  <section class="hero preg"><PregnancyCard /></section>
{:else}
  <section class="hero">
    <CycleRing />
  </section>
{/if}

<button class="log" onclick={() => (app.editing = app.today)}>
  <Glass strong radius="999px" pad="16px 26px">
    <span class="logtxt">{entry ? t("Edit today") : t("Log today")}</span>
  </Glass>
</button>

{#if banner}
  <button class="nudge" class:period={banner.kind === "period"} onclick={() => banner.kind === "backup" ? app.openYou("backup") : (app.editing = app.today)}><i></i>{banner.text}</button>
{/if}

<div class="cards">
  {#if app.settings.mode === "conceive"}<ConceiveCard />{/if}
  <ForecastCard />
  <PillCard />
</div>

{#if entry}
  <Glass class="today-tags">
    <div class="chips">
      {#if entry.flow}<span class="chip flow">{flowLabel(entry.flow)}</span>{/if}
      {#each entry.tags as tag}<span class="chip">{tagLabel(tag, app.customTags)}</span>{/each}
      {#if entry.note}<p class="note">{entry.note}</p>{/if}
    </div>
  </Glass>
{/if}


<style>
  header { display: flex; justify-content: center; margin-bottom: 14px; }
  .date { color: var(--text-2); font-size: 15px; font-weight: 520; }
  .strip { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; margin-bottom: 18px; }
  .dot { display: grid; justify-items: center; gap: 6px; background: none; border: 0; padding: 0; cursor: pointer; }
  .wd { font-size: 12px; color: var(--text-3); font-weight: 600; }
  .n {
    width: 38px; height: 38px; display: grid; place-items: center; border-radius: 50%;
    font-variant-numeric: tabular-nums; font-weight: 600; font-size: 15px;
    border: 1.5px solid color-mix(in oklab, var(--c) 40%, transparent);
  }
  .n.period { background: var(--c); border-color: transparent; color: #2a0612; }
  .n.pred { border: 1.5px dashed var(--bloom); background: none; color: var(--text); }
  .today .n { box-shadow: 0 0 0 3px var(--ink), 0 0 0 5px rgba(255,255,255,0.8); }
  .hero { margin: 0 0 18px; }
  .log { display: block; margin: 0 auto 22px; background: none; border: 0; padding: 0; cursor: pointer; }
  .logtxt { font-weight: 650; font-size: 17px; letter-spacing: 0.01em; }
  .log:active { transform: scale(0.97); }
  .cards { display: grid; gap: 14px; margin-bottom: 14px; }
  .cards:empty { display: none; }
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip { padding: 6px 12px; border-radius: 999px; background: rgba(255,255,255,0.1); font-size: 14px; }
  .chip.flow { background: var(--bloom); color: #2a0612; font-weight: 600; text-transform: capitalize; }
  .note { flex-basis: 100%; margin: 6px 2px 0; color: var(--text-2); }
  .nudge {
    display: flex; align-items: center; gap: 8px; margin: 0 auto 18px; min-height: 44px; padding: 0 16px;
    border-radius: 999px; border: 1px solid var(--glass-edge); background: var(--glass-fill);
    -webkit-backdrop-filter: blur(var(--blur)); backdrop-filter: blur(var(--blur));
    font-size: 13px; color: var(--text-2); cursor: pointer;
  }
  .nudge.period i { background: var(--bloom); }
  .nudge i { width: 6px; height: 6px; border-radius: 50%; background: var(--apricot); }
  .hero.preg { margin-top: 8px; }
</style>
