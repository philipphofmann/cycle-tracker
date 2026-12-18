<!-- Today card for pregnancy mode. No props. Renders nothing until a pregnancy is saved with PregnancySetup. -->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import { t, fmtDay, i18n } from "../i18n/index.svelte";
  import Glass from "../ui/Glass.svelte";
  import { isPregnancy, pregnancyInfo } from "./modes";
  import { clampWeek, weekContent, WEEK_MAX, WEEK_MIN } from "../pregnancy/weeks";

  const saved = $derived(app.extra<unknown>("pregnancy"));
  const info = $derived(isPregnancy(saved) ? pregnancyInfo(saved.lmp, app.today) : null);
  // Week the user is browsing. Null follows the current week.
  let picked = $state<number | null>(null);
  const current = $derived(info ? clampWeek(info.week) : WEEK_MIN);
  const shown = $derived(picked ?? current);
  const content = $derived(weekContent(shown));
  const num = (n: number) => n.toLocaleString(i18n.locale, { maximumFractionDigits: 1 });
  const step = (by: number) => {
    const next = clampWeek(shown + by);
    picked = next === current ? null : next;
  };
  const R = 52, C = 2 * Math.PI * R;
  const nice = (d: string) => fmtDay(d, { day: "numeric", month: "long", year: "numeric" });
  const trimester = (n: number) => (n === 1 ? t("First trimester") : n === 2 ? t("Second trimester") : t("Third trimester"));
</script>

{#if info}
  <Glass class="pc" aria-label={t("Pregnancy")}>
    <div class="row">
      <svg viewBox="0 0 120 120" width="116" height="116" role="img" aria-label={t("{n} percent of the pregnancy", { n: Math.round(info.progress * 100) })}>
        <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="9" />
        <circle cx="60" cy="60" r={R} fill="none" stroke="var(--bloom-soft)" stroke-width="9" stroke-linecap="round"
          stroke-dasharray={C} stroke-dashoffset={C * (1 - info.progress)} transform="rotate(-90 60 60)" />
        <text x="60" y="58" text-anchor="middle" class="display big">{info.week}</text>
        <text x="60" y="78" text-anchor="middle" class="small">{t("weeks")}</text>
      </svg>
      <div class="txt">
        <div class="head">{t("Week {week}, day {day}", { week: info.week, day: info.day })}</div>
        <div class="sub">{trimester(info.trimester)}</div>
        <div class="due">{t("Due {date}", { date: nice(info.dueDate) })}</div>
        <div class="left">
          {#if info.daysLeft > 0}{info.daysLeft === 1 ? t("1 day to go") : t("{n} days to go", { n: info.daysLeft })}
          {:else if info.daysLeft === 0}{t("Due today")}
          {:else}{info.daysLeft === -1 ? t("1 day past the due date") : t("{n} days past the due date", { n: -info.daysLeft })}{/if}
        </div>
      </div>
    </div>
    <p class="note">{t("The due date is an estimate from your last period. An ultrasound can refine it.")}</p>
    {#if content}
      <section class="wk" aria-label={t("Your baby this week")}>
        <div class="wkhead">
          <button type="button" class="nav" onclick={() => step(-1)} disabled={shown <= WEEK_MIN} aria-label={t("Previous week")}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </button>
          <h3 class="display wkt" aria-live="polite">{shown === current ? t("This week") : t("Week {n}", { n: shown })}</h3>
          <button type="button" class="nav" onclick={() => step(1)} disabled={shown >= WEEK_MAX} aria-label={t("Next week")}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
          </button>
        </div>
        {#if shown !== current}
          <button type="button" class="back" onclick={() => (picked = null)}>{t("Back to this week")}</button>
        {/if}
        <div class="blk">
          <div class="lbl">{t("Baby size")}</div>
          <p>{content.g === 0
            ? t("About {cm} cm and under 1 g, similar to {thing}.", { cm: num(content.cm), thing: t(content.thing) })
            : t("About {cm} cm and {g} g, similar to {thing}.", { cm: num(content.cm), g: num(content.g), thing: t(content.thing) })}</p>
        </div>
        <div class="blk">
          <div class="lbl">{t("Development")}</div>
          <p>{t(content.development)}</p>
        </div>
        <div class="blk">
          <div class="lbl">{t("What you may feel")}</div>
          <p>{t(content.experience)}</p>
        </div>
        <p class="note">{t("Sizes and weights are approximate. This is general information and does not replace advice from your midwife or doctor.")}</p>
      </section>
    {/if}
  </Glass>
{/if}

<style>
  .row { display: flex; align-items: center; gap: 18px; }
  svg { flex: none; }
  .big { font-size: 34px; fill: var(--text); }
  .small { font-size: 12px; fill: var(--text-2); font-family: var(--font-ui); }
  .head { font-size: 20px; font-weight: 680; }
  .sub { color: var(--bloom-soft); font-weight: 600; margin-top: 2px; }
  .due { margin-top: 8px; color: var(--text); }
  .left { color: var(--text-2); font-size: 14px; }
  .note { margin: 12px 0 0; font-size: 13px; color: var(--text-3); }
  .wk { margin-top: 16px; padding-top: 14px; border-top: 1px solid rgba(255, 255, 255, 0.12); }
  .wkhead { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
  .wkt { margin: 0; font-size: 20px; font-weight: 620; text-align: center; flex: 1; }
  .nav { width: 44px; height: 44px; border-radius: 22px; border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(255, 255, 255, 0.06); color: var(--text); display: grid; place-items: center; cursor: pointer; transition: background 0.15s; }
  .nav:hover:not(:disabled) { background: rgba(255, 255, 255, 0.12); }
  .nav:disabled { opacity: 0.35; cursor: default; }
  .back { display: block; margin: 4px auto 0; min-height: 44px; padding: 0 14px; border: 0; background: none; color: var(--bloom-soft); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; }
  .blk { margin-top: 10px; }
  .lbl { font-size: 13px; font-weight: 600; color: var(--bloom-soft); }
  .blk p { margin: 2px 0 0; line-height: 1.45; }
  @media (prefers-reduced-motion: reduce) { .nav { transition: none; } }
</style>
