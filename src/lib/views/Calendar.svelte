<script lang="ts">
  import { onMount, tick } from "svelte";
  import { app } from "../state/app.svelte";
  import { addDays, addMonths, monthStart, type ISODate } from "../core/dates";
  import { tagLabel } from "../core/tags";
  import { PHASE_LABEL } from "../ui/phase";
  import {
    LONG_PRESS_MS, datesBetween, lockAxis, movedPastSlop, previewPlacement, swipeStep, targetMonthIndex, type Axis,
  } from "../gestures/calendargestures";
  import type { DayEntry } from "../core/model";
  import Glass from "../ui/Glass.svelte";
  import MonthGrid from "../calendar/MonthGrid.svelte";
  import { t, i18n, fmtDay } from "../i18n/index.svelte";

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

  const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const buzz = () => { try { navigator.vibrate?.(8); } catch { /* not supported */ } };
  const dateOf = (el: Element | null | undefined): ISODate | null => (el?.closest("[data-date]") as HTMLElement | null)?.dataset.date ?? null;

  // Writes run one after the other so a fast drag never races the vault.
  let chain: Promise<unknown> = Promise.resolve();
  const enqueue = (fn: () => Promise<void>) => { chain = chain.then(fn).catch(() => {}); };

  type Press = { id: number; x: number; y: number; t: number; date: ISODate | null; axis: Axis | null; timer: number | undefined; held: boolean; swallow: boolean };
  let press: Press | null = null;
  let suppressUntil = 0;

  // Preview card for a long press.
  let preview = $state<{ date: ISODate; left: number; top: number; above: boolean } | null>(null);
  let cardEl = $state<HTMLElement | undefined>();
  const flowLabel = (f: string) => ({ spotting: t("Spotting flow"), light: t("Light flow"), medium: t("Medium flow"), heavy: t("Heavy flow") })[f] ?? f;
  const pv = $derived.by(() => {
    if (!preview) return null;
    const d = preview.date;
    const info = app.info(d);
    const e = app.days[d];
    let phase = info.phase === "unknown" ? "" : PHASE_LABEL[info.phase];
    if (phase && (info.predicted || (d > app.today && info.phase !== "period"))) phase = t("{phase}, predicted", { phase });
    const tags = (e?.tags ?? []).map((id) => tagLabel(id, app.customTags));
    return { title: fmtDay(d, { weekday: "long", day: "numeric", month: "long" }), phase, flow: e?.flow ? flowLabel(e.flow) : "", tags: tags.slice(0, 4), more: Math.max(0, tags.length - 4) };
  });

  function showPreview(d: ISODate) {
    const cell = document.querySelector(`[data-date="${d}"]`);
    if (!cell) return;
    const r = cell.getBoundingClientRect();
    const p = previewPlacement(r, { w: 232, h: 132 }, { w: window.innerWidth, h: window.innerHeight }, 170);
    preview = { date: d, ...p };
    buzz();
  }
  function closePreview() { if (preview) preview = null; }
  $effect(() => {
    // Place the card again with its real size once it is rendered.
    if (!preview || !cardEl) return;
    const r = document.querySelector(`[data-date="${preview.date}"]`)?.getBoundingClientRect();
    if (!r) return;
    const c = cardEl.getBoundingClientRect();
    const p = previewPlacement(r, { w: c.width, h: c.height }, { w: window.innerWidth, h: window.innerHeight }, 170);
    if (Math.abs(p.top - preview.top) > 1 || Math.abs(p.left - preview.left) > 1) preview = { ...preview, ...p };
  });

  // Drag across days in edit mode.
  type Paint = { mark: boolean; last: ISODate; changed: Map<ISODate, DayEntry | undefined> };
  let paint: Paint | null = null;
  let undo = $state<{ n: number; items: [ISODate, DayEntry | undefined][] } | null>(null);
  let undoTimer: number | undefined;

  function applyDay(d: ISODate) {
    if (!paint || paint.changed.has(d)) return;
    const cur = app.days[d];
    if (!!cur?.flow === paint.mark) return;
    paint.changed.set(d, cur ? ($state.snapshot(cur) as DayEntry) : undefined);
    const mark = paint.mark;
    enqueue(async () => {
      const now = app.days[d];
      const next: DayEntry = { ...(now ?? { tags: [] }), date: d, tags: now?.tags ? [...now.tags] : [], updatedAt: Date.now() };
      if (mark) next.flow = "medium"; else delete next.flow;
      await app.saveDay(next);
    });
    buzz();
  }
  function startPaint(d: ISODate) {
    paint = { mark: !app.days[d]?.flow, last: d, changed: new Map() };
    applyDay(d);
  }
  function paintTo(d: ISODate) {
    if (!paint || d === paint.last) return;
    for (const x of datesBetween(paint.last, d)) applyDay(x);
    paint.last = d;
  }
  function endPaint() {
    const p = paint;
    paint = null;
    if (!p || p.changed.size < 2) return;
    clearTimeout(undoTimer);
    undo = { n: p.changed.size, items: [...p.changed] };
    undoTimer = window.setTimeout(() => (undo = null), 5000);
  }
  function runUndo() {
    const u = undo;
    undo = null;
    clearTimeout(undoTimer);
    if (!u) return;
    for (const [d, prev] of u.items) enqueue(() => app.saveDay(prev ? { ...prev, updatedAt: Date.now() } : { date: d, tags: [], updatedAt: Date.now() }));
  }

  // Swipe to the next or previous month.
  function stepMonth(step: -1 | 1) {
    const els = [...document.querySelectorAll<HTMLElement>(".months [data-month]")];
    if (!els.length) return;
    const line = parseFloat(getComputedStyle(els[0]).scrollMarginTop) || 0;
    const i = targetMonthIndex(els.map((e) => e.getBoundingClientRect().top), line, step);
    if (i < 0) return;
    buzz();
    els[i].scrollIntoView({ block: "start", behavior: reduceMotion() ? "auto" : "smooth" });
  }

  function clearPress() { if (press) { clearTimeout(press.timer); press = null; } }

  function onDown(e: PointerEvent) {
    if (!e.isPrimary || (e.pointerType === "mouse" && e.button !== 0)) return;
    const hadPreview = !!preview;
    closePreview();
    clearPress();
    const date = dateOf(e.target as Element);
    const p: Press = { id: e.pointerId, x: e.clientX, y: e.clientY, t: e.timeStamp, date, axis: null, timer: undefined, held: false, swallow: hadPreview };
    if (date && !editMode && e.pointerType !== "mouse") {
      p.timer = window.setTimeout(() => { p.held = true; showPreview(date); }, LONG_PRESS_MS);
    }
    press = p;
  }
  function onMove(e: PointerEvent) {
    const p = press;
    if (!p || e.pointerId !== p.id || p.held) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (p.axis === null) {
      if (movedPastSlop(dx, dy)) clearTimeout(p.timer);
      p.axis = lockAxis(dx, dy);
      if (p.axis === "x" && editMode && p.date) startPaint(p.date);
    }
    if (p.axis === "x" && editMode && paint) {
      const d = dateOf(document.elementFromPoint(e.clientX, e.clientY));
      if (d) paintTo(d);
    }
  }
  function onUp(e: PointerEvent) {
    const p = press;
    if (!p || e.pointerId !== p.id) return;
    clearPress();
    if (p.axis === "x" || p.held || p.swallow) suppressUntil = performance.now() + 400;
    if (paint) { endPaint(); return; }
    if (p.axis === "x" && !editMode) {
      const s = swipeStep(e.clientX - p.x, e.timeStamp - p.t);
      if (s) stepMonth(s);
    }
  }
  function onCancel() { clearPress(); if (paint) endPaint(); }
  function onClickCapture(e: MouseEvent) {
    if (performance.now() < suppressUntil) { e.stopPropagation(); e.preventDefault(); }
  }
  function onContext(e: MouseEvent) {
    // Right click, the menu key and Android long press show the preview too.
    const d = dateOf(e.target as Element);
    if (!d) return;
    e.preventDefault();
    if (!editMode) showPreview(d);
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === "Escape") { closePreview(); return; }
    const delta = ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 } as Record<string, number>)[e.key];
    const d = dateOf(e.target as Element);
    if (!delta || !d || e.altKey || e.ctrlKey || e.metaKey) return;
    const next = document.querySelector<HTMLElement>(`[data-date="${addDays(d, delta)}"]`);
    if (next) { e.preventDefault(); next.focus(); }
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

<svelte:window onscroll={closePreview} onpointerdown={(e) => { if (!(e.target as Element).closest?.(".months")) closePreview(); }} />

<!-- Gestures are shortcuts. Tapping a day, the Today button and the arrow keys do the same jobs. -->
<div
  class="months"
  role="presentation"
  onpointerdown={onDown} onpointermove={onMove} onpointerup={onUp} onpointercancel={onCancel}
  onclickcapture={onClickCapture} oncontextmenu={onContext} onkeydown={onKey}
>
  {#each months as m, i (m)}
    {#if i - 12 === 4}<p class="rough">{t("Rough estimates. Dates may shift by several days.")}</p>{/if}
    <MonthGrid month={m} onpick={pick} />
  {/each}
</div>

{#if pv && preview}
  <div bind:this={cardEl} class="pv" class:below={!preview.above} style:left="{preview.left}px" style:top="{preview.top}px" aria-hidden="true">
    <Glass strong radius="var(--r-m)" pad="12px 14px">
      <p class="pt">{pv.title}</p>
      {#if pv.phase}<p class="pp">{pv.phase}</p>{/if}
      {#if pv.flow || pv.tags.length}
        <p class="pc">
          {#if pv.flow}<span class="chip flow">{pv.flow}</span>{/if}
          {#each pv.tags as tg}<span class="chip">{tg}</span>{/each}
          {#if pv.more}<span class="chip">{t("{n} more", { n: pv.more })}</span>{/if}
        </p>
      {/if}
    </Glass>
  </div>
{/if}

{#if undo}
  <div class="undo" role="status">
    <span class="sr">{t("{n} days changed", { n: undo.n })}</span>
    <Glass strong class="pill" radius="999px" pad="0">
      <button class="tog" onclick={runUndo}>{t("Undo")}</button>
    </Glass>
  </div>
{/if}

<style>
  .months { touch-action: pan-y; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
  .pv { position: fixed; z-index: 30; width: 232px; pointer-events: none; animation: pvin 0.14s ease-out; }
  @keyframes pvin { from { opacity: 0; transform: scale(0.96); } }
  .undo :global(.glass), .pv :global(.glass) { background: color-mix(in oklab, var(--ink) 80%, transparent); }
  .pv p { margin: 0; }
  .pt { font-weight: 600; font-size: 15px; }
  .pp { margin-top: 2px; font-size: 13px; color: var(--text-2); }
  .pc { margin-top: 8px !important; display: flex; flex-wrap: wrap; gap: 4px; }
  .chip { padding: 2px 8px; border-radius: 999px; font-size: 12px; border: 1px solid var(--glass-edge); color: var(--text-2); }
  .chip.flow { background: color-mix(in oklab, var(--bloom) 22%, transparent); color: var(--text); border-color: transparent; }
  .undo { position: fixed; z-index: 31; left: 0; right: 0; bottom: calc(var(--safe-bottom) + 108px); display: flex; justify-content: center; animation: pvin 0.14s ease-out; }
  .scrim { position: fixed; left: 0; right: 0; z-index: 4; pointer-events: none; }
  /* The light theme turns these fades into soft blurs, so the aurora shows through. Dark keeps the solid fades. */
  .scrim.top { top: 0; height: 88px; background: linear-gradient(to bottom, color-mix(in oklab, var(--ink) var(--cal-scrim-a), transparent) 60%, transparent); -webkit-backdrop-filter: var(--cal-scrim-bf); backdrop-filter: var(--cal-scrim-bf); -webkit-mask-image: var(--cal-mask-st); mask-image: var(--cal-mask-st); }
  .scrim.bottom { bottom: 0; height: 112px; background: linear-gradient(to top, color-mix(in oklab, var(--ink) var(--cal-scrim-a), transparent) 50%, transparent); -webkit-backdrop-filter: var(--cal-scrim-bf); backdrop-filter: var(--cal-scrim-bf); -webkit-mask-image: var(--cal-mask-sb); mask-image: var(--cal-mask-sb); }
  .top { position: sticky; top: calc(var(--safe-top) + 8px); z-index: 5; margin-bottom: 8px; isolation: isolate; }
  .top::before {
    content: ""; position: absolute; z-index: -1; left: -18px; right: -18px; bottom: -20px; top: calc(-1 * (var(--safe-top) + 8px));
    background: var(--cal-top-bg);
    -webkit-backdrop-filter: var(--cal-top-bf); backdrop-filter: var(--cal-top-bf);
    -webkit-mask-image: var(--cal-mask-top); mask-image: var(--cal-mask-top);
  }
  .bar { margin-bottom: 8px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
  .actions { display: flex; align-items: center; gap: 8px; }
  .ttl { margin: 0; font-size: 30px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.2; }
  :global(.pill) { flex: none; }
  .tog {
    display: block; min-height: 44px; padding: 0 20px; border-radius: 999px; border: 1px solid var(--glass-edge);
    background: transparent; color: var(--text); font-weight: 600; font-size: 15px; cursor: pointer;
  }
  .tog.on { background: var(--bloom); border-color: transparent; color: var(--on-fill); }
  .hint { margin: 0 4px 12px; font-size: 14px; color: var(--text-2); }
  :global(.legend) { min-height: 36px; display: flex; align-items: center; -webkit-backdrop-filter: var(--cal-scrim-bf); backdrop-filter: var(--cal-scrim-bf); }
  ul { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 2px 9px; font-size: 12px; letter-spacing: -0.01em; color: var(--text-2); }
  li { display: flex; align-items: center; gap: 4px; white-space: nowrap; }
  .k { display: inline-block; flex: none; box-sizing: border-box; }
  .k.logged { width: 10px; height: 10px; border-radius: 50%; background: var(--bloom); }
  .k.pred { width: 10px; height: 10px; border-radius: 50%; border: 1.5px dashed var(--bloom); }
  .k.band { width: 16px; height: 10px; border-radius: 5px; border: 1px solid var(--iris); background: color-mix(in oklab, var(--iris) 16%, transparent); }
  .k.ovu { width: 8px; height: 8px; background: var(--pearl-t); transform: rotate(45deg); margin: 0 1px; }
  .k.mark { width: 10px; height: 2px; border-radius: 1px; background: var(--text-2); }
  .wds { display: grid; grid-template-columns: repeat(7, 1fr); height: 28px; margin-top: 4px; align-items: center; }
  .wds > span { text-align: center; font-size: 12px; font-weight: 500; color: var(--text-2); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
  .rough {
    display: flex; align-items: center; gap: 12px; margin: 0 0 24px; font-size: 13px; color: var(--text-2);
  }
  .rough::before, .rough::after { content: ""; flex: 1; height: 1px; background: var(--glass-edge); }
</style>
