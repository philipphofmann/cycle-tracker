<script lang="ts">
  import { app } from "../state/app.svelte";
  import { addDays, daysInMonth, weekdayMon, type ISODate } from "../core/dates";

  let { month, onpick }: { month: ISODate; onpick: (d: ISODate) => void } = $props();

  const title = $derived(new Date(month + "T12:00").toLocaleDateString(undefined, { month: "long", year: "numeric" }));
  const lead = $derived(weekdayMon(month));
  const count = $derived(daysInMonth(month));
  // Predictions get less certain further out. From the fourth month ahead the marks fade, down to 45 percent.
  const ahead = $derived((+month.slice(0, 4) - +app.today.slice(0, 4)) * 12 + (+month.slice(5, 7) - +app.today.slice(5, 7)));
  const conf = $derived(Math.max(0.45, Math.min(1, 1 - (ahead - 3) * 0.1)));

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
  const wd = ["M", "T", "W", "T", "F", "S", "S"];
</script>

<section class="month" data-month={month.slice(0, 7)} aria-label={title} style:--conf={conf}>
  <h2 class="display">{title}</h2>
  {#if ahead >= 4}<p class="rough">Rough estimate. Predictions this far ahead can shift by several days.</p>{/if}
  <div class="wds" aria-hidden="true">{#each wd as w}<span>{w}</span>{/each}</div>
  <div class="grid">
    {#each cells as c, i (c.d)}
      <button
        class="cell"
        class:band={c.band} class:bl={c.bandL} class:br={c.bandR}
        style:grid-column-start={i === 0 ? lead + 1 : null}
        onclick={() => onpick(c.d)}
        aria-label={new Date(c.d + "T12:00").toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" }) + (c.logged ? ", period" : c.pred ? ", predicted period" : c.ovu ? ", predicted ovulation" : c.band ? ", fertile window" : "") + (c.mark ? ", has notes" : "")}
        aria-current={c.today ? "date" : undefined}
      >
        <span class="n" class:logged={c.logged} class:pred={c.pred} class:today={c.today}>{c.n}{#if c.ovu}<i class="ovu"></i>{/if}</span>
        {#if c.mark}<i class="mark"></i>{/if}
      </button>
    {/each}
  </div>
</section>

<style>
  .month { margin: 0 0 28px; scroll-margin-top: 96px; }
  h2 { margin: 0 0 10px 4px; font-size: 26px; font-weight: 420; }
  .wds, .grid { display: grid; grid-template-columns: repeat(7, 1fr); }
  .wds span { text-align: center; font-size: 12px; font-weight: 600; color: var(--text-3); padding-bottom: 4px; }
  .cell {
    position: relative; height: 52px; padding: 0; border: 0; background: none; cursor: pointer;
    display: grid; grid-template-rows: 36px 10px; justify-items: center; align-items: center;
  }
  .cell.band { background: color-mix(in oklab, var(--iris) calc(22% * var(--conf, 1)), transparent); }
  .rough { margin: -4px 4px 10px; font-size: 13px; color: var(--text-3); }
  .cell.bl { border-radius: 24px 0 0 24px; }
  .cell.br { border-radius: 0 24px 24px 0; }
  .cell.bl.br { border-radius: 24px; }
  .n {
    width: 36px; height: 36px; position: relative; display: grid; place-items: center; border-radius: 50%;
    font-variant-numeric: tabular-nums; font-size: 15px; font-weight: 560; color: var(--text);
    box-sizing: border-box; transition: transform 0.15s;
  }
  .cell:active .n { transform: scale(0.92); }
  .n.logged { background: var(--bloom); color: #2a0612; font-weight: 700; box-shadow: 0 6px 18px -6px var(--bloom); }
  .n.pred { border: 1.5px dashed color-mix(in oklab, var(--bloom) calc(100% * var(--conf, 1)), transparent); }
  .n.today:not(.logged) { background: rgba(255,255,255,0.14); box-shadow: 0 0 0 1.5px rgba(255,255,255,0.85); font-weight: 700; }
  .n.today.logged { box-shadow: 0 0 0 2px var(--ink), 0 0 0 3.5px rgba(255,255,255,0.85); }
  .mark { grid-row: 2; width: 4px; height: 4px; border-radius: 50%; background: var(--pearl); }
  .ovu { position: absolute; top: 3px; left: calc(50% - 3px); width: 6px; height: 6px; border-radius: 50%; background: var(--pearl); box-shadow: 0 0 0 1.5px color-mix(in oklab, var(--iris) 70%, transparent); opacity: var(--conf, 1); pointer-events: none; }
</style>
