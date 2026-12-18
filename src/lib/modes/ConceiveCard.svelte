<!-- Today card for conceive mode. No props. Reads app state. -->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import { t, i18n } from "../i18n/index.svelte";
  import Glass from "../ui/Glass.svelte";
  import { fertilityToday } from "./modes";

  const cycleStart = $derived(app.periods.filter((p) => p.start <= app.today).at(-1)?.start ?? null);
  const predicted = $derived(app.predictions.find((p) => p.fertileEnd >= app.today) ?? null);
  const f = $derived(fertilityToday({ today: app.today, days: app.days, cycleStart, predicted }));
  const word = $derived({ low: t("Low"), high: t("High"), peak: t("Peak") });
  const fmtTemp = (n: number) => n.toLocaleString(i18n.locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
</script>

<Glass class="cc" aria-label={t("Fertility today")}>
  <div class="top">
    <span class="lbl">{t("Fertility today")}</span>
    <span class="pill {f.level}">{word[f.level]}</span>
  </div>
  <div class="meter" aria-hidden="true">
    <i class:on={true}></i><i class:on={f.level !== "low"}></i><i class:on={f.level === "peak"}></i>
  </div>
  <ul>
    {#each f.reasons as r}<li>{r}</li>{/each}
  </ul>
  {#if f.shift}
    <p class="conf">
      {t("Temperature shift found. Coverline {temp} °C. Ovulation most likely on {date}.", { temp: fmtTemp(f.shift.coverline), date: f.confirmedOvulation ?? "" })}
    </p>
  {/if}
  <p class="note">{t("This is an estimate. It is not contraception.")}</p>
</Glass>

<style>
  .top { display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .lbl { font-weight: 620; color: var(--text-2); font-size: 15px; }
  .pill { padding: 4px 14px; border-radius: 999px; font-weight: 650; font-size: 15px; border: 1px solid var(--glass-edge); }
  .pill.low { color: var(--text-2); }
  .pill.high { color: var(--iris-t); border-color: var(--iris-t); background: rgba(143, 123, 255, 0.14); }
  .pill.peak { color: #1d1030; background: var(--pearl); border-color: var(--pearl-line); }
  .meter { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin: 14px 0 12px; }
  .meter i { height: 6px; border-radius: 3px; background: rgba(var(--wh), 0.12); }
  .meter i.on:nth-child(1) { background: var(--text-3); }
  .meter i.on:nth-child(2) { background: var(--iris); }
  .meter i.on:nth-child(3) { background: var(--pearl-t); }
  ul { margin: 0; padding-left: 18px; display: grid; gap: 6px; font-size: 15px; color: var(--text); }
  .conf { margin: 12px 0 0; font-size: 14px; color: var(--pearl-t); font-weight: 560; }
  .note { margin: 12px 0 0; font-size: 13px; color: var(--text-3); }
</style>
