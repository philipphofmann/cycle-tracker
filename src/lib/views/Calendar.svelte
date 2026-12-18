<script lang="ts">
  import { onMount, tick } from "svelte";
  import { app } from "../state/app.svelte";
  import { addMonths, monthStart, type ISODate } from "../core/dates";
  import type { DayEntry } from "../core/model";
  import Glass from "../ui/Glass.svelte";
  import MonthGrid from "../calendar/MonthGrid.svelte";
  import { t, i18n } from "../i18n/index.svelte";

  const thisMonth = $derived(monthStart(app.today));
  const months = $derived(Array.from({ length: 25 }, (_, i) => addMonths(thisMonth, i - 12)));
  let editMode = $state(false);
  let todayVisible = $state(true);

  // The grid starts on Monday in every language. 2024-01-01 is a Monday.
  const wdLong = $derived(Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(i18n.locale, { weekday: "long" })));
  const wdShort = $derived(Array.from({ length: 7 }, (_, i) => new Date(2024, 0, 1 + i).toLocaleDateString(i18n.locale, { weekday: "narrow" })));

  async function pick(d: ISODate) {
    if (!editMode) { app.editing = d; return; }
    const cur = app.days[d];
    const next: DayEntry = { ...(cur ?? { tags: [] }), date: d, tags: cur?.tags ? [...cur.tags] : [], updatedAt: Date.now() };
    if (cur?.flow) delete next.flow; else next.flow = "medium";
    await app.saveDay(next);
  }

  function monthEl(): Element | null {
    return document.querySelector(`[data-month="${thisMonth.slice(0, 7)}"]`);
  }

  function toToday() {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    monthEl()?.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
  }

  onMount(() => {
    let io: IntersectionObserver | undefined;
    (async () => {
      await tick();
      monthEl()?.scrollIntoView({ block: "start" });
      const el = monthEl();
      if (el) {
        io = new IntersectionObserver((es) => { todayVisible = es[es.length - 1].isIntersecting; }, { rootMargin: "-190px 0px -100px 0px" });
        io.observe(el);
      }
    })();
    return () => io?.disconnect();
  });
</script>

<div class="scrim top" aria-hidden="true"></div>
<div class="scrim bottom" aria-hidden="true"></div>

<div class="top">
  <div class="bar">
    <h1 class="ttl">{t("Calendar")}</h1>
    <div class="actions">
      {#if !todayVisible}
        <Glass strong class="pill" radius="999px" pad="0">
          <button class="tog" onclick={toToday}>{t("Today")}</button>
        </Glass>
      {/if}
      <Glass strong class="pill" radius="999px" pad="0">
        <button class="tog" class:on={editMode} aria-pressed={editMode} onclick={() => (editMode = !editMode)}>
          {editMode ? t("Done") : t("Edit period")}
        </button>
      </Glass>
    </div>
  </div>

  <Glass class="legend" radius="var(--r-s)" pad="6px 12px">
    <ul aria-label={t("Legend")}>
      <li><i class="k logged" aria-hidden="true"></i>{t("Period")}</li>
      <li><i class="k pred" aria-hidden="true"></i>{t("Predicted")}</li>
      {#if app.settings.showFertility}
        <li><i class="k band" aria-hidden="true"></i>{t("Fertile")}</li>
        <li><i class="k ovu" aria-hidden="true"></i>{t("Ovulation")}</li>
      {/if}
      <li><i class="k mark" aria-hidden="true"></i>{t("Notes")}</li>
    </ul>
  </Glass>

  <div class="wds">
    {#each wdShort as w, i}<span><span aria-hidden="true">{w}</span><span class="sr">{wdLong[i]}</span></span>{/each}
  </div>
</div>
{#if editMode}<p class="hint">{t("Tap days to mark your period.")}</p>{/if}

<div class="months">
  {#each months as m, i (m)}
    {#if i - 12 === 4}<p class="rough">{t("Rough estimates. Dates may shift by several days.")}</p>{/if}
    <MonthGrid month={m} onpick={pick} />
  {/each}
</div>

<style>
  .scrim { position: fixed; left: 0; right: 0; z-index: 4; pointer-events: none; }
  .scrim.top { top: 0; height: 88px; background: linear-gradient(to bottom, color-mix(in oklab, var(--ink) 94%, transparent) 60%, transparent); }
  .scrim.bottom { bottom: 0; height: 112px; background: linear-gradient(to top, color-mix(in oklab, var(--ink) 94%, transparent) 50%, transparent); }
  .top { position: sticky; top: calc(var(--safe-top) + 8px); z-index: 5; margin-bottom: 8px; isolation: isolate; }
  .top::before {
    content: ""; position: absolute; z-index: -1; left: -18px; right: -18px; bottom: -20px; top: calc(-1 * (var(--safe-top) + 8px));
    background: linear-gradient(to bottom, var(--ink) calc(100% - 20px), transparent);
  }
  .bar { margin-bottom: 8px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .actions { display: flex; align-items: center; gap: 8px; }
  .ttl { margin: 0; font-size: 30px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.2; }
  :global(.pill) { flex: none; }
  .tog {
    display: block; min-height: 44px; padding: 0 20px; border-radius: 999px; border: 1px solid var(--glass-edge);
    background: transparent; color: var(--text); font-weight: 600; font-size: 15px; cursor: pointer;
  }
  .tog.on { background: var(--bloom); border-color: transparent; color: var(--ink); min-height: 48px; }
  .hint { margin: 0 4px 12px; font-size: 14px; color: var(--text-2); }
  :global(.legend) { min-height: 36px; display: flex; align-items: center; }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 2px 9px; font-size: 12px; letter-spacing: -0.01em; color: var(--text-2); }
  li { display: flex; align-items: center; gap: 4px; white-space: nowrap; }
  .k { display: inline-block; flex: none; box-sizing: border-box; }
  .k.logged { width: 10px; height: 10px; border-radius: 50%; background: var(--bloom); }
  .k.pred { width: 10px; height: 10px; border-radius: 50%; border: 1.5px dashed var(--bloom); }
  .k.band { width: 16px; height: 10px; border-radius: 5px; border: 1px solid var(--iris); background: color-mix(in oklab, var(--iris) 16%, transparent); }
  .k.ovu { width: 8px; height: 8px; background: var(--pearl); transform: rotate(45deg); margin: 0 1px; }
  .k.mark { width: 10px; height: 2px; border-radius: 1px; background: var(--text-2); }
  .wds { display: grid; grid-template-columns: repeat(7, 1fr); height: 28px; margin-top: 4px; align-items: center; }
  .wds > span { text-align: center; font-size: 12px; font-weight: 500; color: var(--text-2); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .rough {
    display: flex; align-items: center; gap: 12px; margin: 0 0 24px; font-size: 13px; color: var(--text-2);
  }
  .rough::before, .rough::after { content: ""; flex: 1; height: 1px; background: var(--glass-edge); }
</style>
