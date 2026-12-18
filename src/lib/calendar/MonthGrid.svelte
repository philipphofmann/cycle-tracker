<script lang="ts">
  import { app } from "../state/app.svelte";
  import { addDays, daysInMonth, weekdayMon, type ISODate } from "../core/dates";
  import { t, fmtDay } from "../i18n/index.svelte";

  let { month, onpick }: { month: ISODate; onpick: (d: ISODate) => void } = $props();

  const title = $derived(fmtDay(month, { month: "long", year: "numeric" }));
  const lead = $derived(weekdayMon(month));
  const count = $derived(daysInMonth(month));
  // Predictions get less certain further out. From the fourth month ahead the marks fade, but never below 70 percent, so they keep 3:1 contrast.
  const ahead = $derived((+month.slice(0, 4) - +app.today.slice(0, 4)) * 12 + (+month.slice(5, 7) - +app.today.slice(5, 7)));
  const conf = $derived(Math.max(0.7, Math.min(1, 1 - (ahead - 3) * 0.1)));

  type Cell = { d: ISODate; n: number; logged: boolean; pred: boolean; band: boolean; bandL: boolean; bandR: boolean; ovu: boolean; mark: boolean; today: boolean; col: number };

  function band(d: ISODate): boolean {
    if (!app.settings.showFertility) return false;
    const p = app.info(d).phase;
    return p === "fertile" || p === "ovulation";
  }

  const cells = $derived.by(() => {
    const out: Cell[] = [];
    for (let i = 0; i < count; i++) {
      const d = addDays(month, i);
      const info = app.info(d);
      const col = (lead + i) % 7;
      const b = band(d);
      const e = app.days[d];
      out.push({
        d, n: i + 1, col,
        logged: info.phase === "period" && !info.predicted,
        pred: info.phase === "period" && info.predicted,
        band: b,
        bandL: b && (col === 0 || !band(addDays(d, -1))),
        bandR: b && (col === 6 || !band(addDays(d, 1))),
        ovu: app.settings.showFertility && info.phase === "ovulation",
        mark: !!e && (e.tags.length > 0 || !!e.note),
        today: d === app.today,
      });
    }
    return out;
  });
  function label(c: Cell): string {
    const parts = [fmtDay(c.d, { weekday: "long", day: "numeric", month: "long" })];
    if (c.logged) parts.push(t("period"));
    if (c.pred) parts.push(t("predicted period"));
    if (c.band) parts.push(t("fertile window"));
    if (c.ovu) parts.push(t("predicted ovulation"));
    if (c.mark) parts.push(t("has notes"));
    if (c.today) parts.push(t("today"));
    return parts.join(", ");
  }
</script>

<section class="month" class:far={ahead >= 4} data-month={month.slice(0, 7)} aria-label={title} style:--conf={conf}>
  <h2 class="display">{title}</h2>
  <div class="grid">
    {#each cells as c, i (c.d)}
      <button
        class="cell"
        class:band={c.band} class:bl={c.bandL} class:br={c.bandR}
        style:grid-column-start={i === 0 ? lead + 1 : null}
        data-date={c.d}
        onclick={() => onpick(c.d)}
        aria-label={label(c)}
        aria-current={c.today ? "date" : undefined}
      >
        <span class="n" class:logged={c.logged} class:pred={c.pred} class:today={c.today}>{c.n}{#if c.ovu}<i class="ovu" aria-hidden="true"></i>{/if}</span>
        {#if c.mark}<i class="mark" aria-hidden="true"></i>{/if}
      </button>
    {/each}
  </div>
</section>

<style>
  .month { margin: 0 0 28px; scroll-margin-top: calc(var(--safe-top) + 156px); }
  h2 { margin: 0 0 6px 4px; font-size: 26px; font-weight: 420; }
  .grid { display: grid; grid-template-columns: repeat(7, 1fr); }
  .cell {
    position: relative; display: flex; flex-direction: column; align-items: center; justify-content: flex-start;
    width: 100%; height: 48px; padding: 0; border: 0; background: none; cursor: pointer;
    -webkit-tap-highlight-color: transparent;
    /* A long press shows a preview, so the system callout and text selection stay off. */
    -webkit-touch-callout: none; -webkit-user-select: none; user-select: none;
  }
  /* The fertile band sits behind the number row only, centered on the 36px circle. */
  .cell.band::before {
    content: ""; position: absolute; left: 0; right: 0; top: 1px; height: 38px; box-sizing: border-box; pointer-events: none;
    background: color-mix(in oklab, var(--iris) calc(16% * var(--conf, 1)), transparent);
    border: 0 solid var(--iris); border-top-width: 1px; border-bottom-width: 1px;
  }
  .far .cell.band::before { border-style: dashed; background: color-mix(in oklab, var(--iris) 7%, transparent); }
  .cell.bl::before { left: 2px; border-left-width: 1px; border-radius: 19px 0 0 19px; }
  .cell.br::before { right: 2px; border-right-width: 1px; border-radius: 0 19px 19px 0; }
  .cell.bl.br::before { border-radius: 19px; }
  .n {
    width: 36px; height: 36px; position: relative; display: grid; place-items: center; border-radius: 50%; margin: 2px auto 0;
    font-variant-numeric: tabular-nums; font-size: 15px; font-weight: 560; color: var(--text);
    box-sizing: border-box; transition: transform 0.15s;
  }
  .cell:active .n { transform: scale(0.92); }
  .n.logged { background: var(--bloom); color: #2a0612; font-weight: 700; box-shadow: 0 6px 18px -6px var(--bloom); }
  .n.pred { border: 1.5px dashed color-mix(in oklab, var(--bloom) calc(100% * var(--conf, 1)), transparent); }
  .n.today { font-weight: 600; }
  .n.today::after { content: ""; position: absolute; inset: -3px; border-radius: 50%; border: 2px solid var(--text); pointer-events: none; }
  .n.today.logged::after { inset: -4px; }
  /* Inside the fertile band the today ring stays within the band. */
  .cell.band .n.today::after { inset: 0; }
  .cell.band .n.today.logged::after { inset: -1px; }
  .mark { position: absolute; top: 42px; left: calc(50% - 5px); width: 10px; height: 2px; border-radius: 1px; background: var(--text-2); pointer-events: none; }
  /* Sits under the number, inside the fertile band, so it does not cross the band edge. */
  .ovu { position: absolute; bottom: 3px; left: calc(50% - 2.5px); width: 5px; height: 5px; background: var(--pearl-t); transform: rotate(45deg); pointer-events: none; }
</style>
