<!--
  Everything you track. Lists each tag logged on at least two days in the last 6 cycles.
  Needs no props. Add it to the Insights view as <EverythingTracked />.
-->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import Glass from "../ui/Glass.svelte";
  import { CATEGORIES, tagLabel } from "../core/tags";
  import { CATEGORY_ICONS, DEFAULT_ICON } from "../ui/icons";
  import { PHASE_COLOR } from "../ui/phase";
  import type { Phase } from "../core/cycles";
  import { t } from "../i18n/index.svelte";
  import { OTHER_CATEGORY, TRACKED_CYCLES, TRACKED_MIN_DAYS, TRACKED_TOP, summarizeTracked } from "./tracked";

  const groups = $derived(
    summarizeTracked(Object.values(app.days), app.periods, {
      today: app.today,
      customTags: app.customTags,
      labelOf: (id) => tagLabel(id, app.customTags),
      phaseOf: (d) => app.info(d).phase,
      hidden: app.extra<string[]>("hiddenCategories"),
    }),
  );
  const mostly = (p: Phase) =>
    p === "period" ? t("Mostly during your period")
    : p === "follicular" ? t("Mostly in the follicular phase")
    : p === "fertile" ? t("Mostly in the fertile window")
    : p === "ovulation" ? t("Mostly around ovulation")
    : p === "late" ? t("Mostly when your period is late")
    : t("Mostly in the luteal phase");
  let open = $state<Record<string, boolean>>({});
  const catLabel = (id: string) => (id === OTHER_CATEGORY ? t("Other") : t(CATEGORIES.find((c) => c.id === id)?.label ?? id));
</script>

<section aria-labelledby="et-h">
  <h2 id="et-h">{t("Everything you track")}</h2>
  {#if groups.length === 0}
    <Glass pad="16px"><p class="plain">{t("Tags you log on at least {n} days in your last {cycles} cycles show up here.", { n: TRACKED_MIN_DAYS, cycles: TRACKED_CYCLES })}</p></Glass>
  {:else}
    <Glass pad="6px 16px 8px">
      {#each groups as g (g.category)}
        {@const all = !!open[g.category]}
        {@const shown = all ? g.tags : g.tags.slice(0, TRACKED_TOP)}
        <div class="grp" role="group" aria-label={catLabel(g.category)}>
          <h3>
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">
              {#each CATEGORY_ICONS[g.category] ?? DEFAULT_ICON as d}<path {d} />{/each}
            </svg>
            {catLabel(g.category)}
          </h3>
          <ul>
            {#each shown as tag (tag.id)}
              <li>
                <span class="name">{tag.label}</span>
                <span class="n">{t("{n} days", { n: tag.days })}</span>
                {#if tag.phase}
                  <span class="ph"><i style="background:{PHASE_COLOR[tag.phase]}"></i>{mostly(tag.phase)}</span>
                {/if}
              </li>
            {/each}
          </ul>
          {#if g.tags.length > TRACKED_TOP}
            <button class="more" aria-expanded={all} onclick={() => (open[g.category] = !all)}>{all ? t("Show fewer") : t("Show all {n}", { n: g.tags.length })}</button>
          {/if}
        </div>
      {/each}
    </Glass>
  {/if}
</section>

<style>
  .plain { margin: 0; color: var(--text-2); font-size: 14.5px; }
  .grp + .grp { border-top: 1px solid rgba(255,255,255,0.07); }
  h3 { display: flex; align-items: center; gap: 8px; margin: 0; padding: 12px 0 4px; font-size: 13.5px; font-weight: 600; color: var(--text-2); }
  h3 svg { width: 18px; height: 18px; flex: none; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { display: grid; grid-template-columns: 1fr auto; column-gap: 12px; align-items: baseline; padding: 7px 0; }
  .name { font-weight: 600; min-width: 0; overflow-wrap: anywhere; }
  .n { font-variant-numeric: tabular-nums; font-weight: 600; color: var(--text-2); font-size: 14px; }
  .ph { grid-column: 1 / -1; display: flex; align-items: center; gap: 6px; font-size: 12.5px; color: var(--text-3); }
  .ph i { width: 8px; height: 8px; border-radius: 50%; flex: none; }
  .more { display: block; width: 100%; min-height: 44px; border: 0; background: none; border-radius: var(--r-m); cursor: pointer; font-weight: 600; font-size: 14.5px; color: var(--text); }
  .more:active { transform: scale(0.98); }
  @media (prefers-reduced-motion: reduce) { .more:active { transform: none; } }
</style>
