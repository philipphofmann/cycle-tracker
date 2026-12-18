<!--
  Log sheet. A bottom sheet over the aurora. Every change saves at once.
  The sheet edits one day at a time. The arrows in the header switch the day.
-->
<script lang="ts">
  import { onMount, tick, untrack } from "svelte";
  import { app } from "../state/app.svelte";
  import { addDays } from "../core/dates";
  import { CATEGORIES, hiddenCategoryIds, isScaled } from "../core/tags";
  import type { Flow } from "../core/model";
  import { CATEGORY_ICONS, DEFAULT_ICON, FLOW_ICONS } from "../ui/icons";
  import { t, fmtDay } from "../i18n/index.svelte";
  import Glass from "../ui/Glass.svelte";
  import { PHASE_COLOR } from "../ui/phase";
  import { follow, lockAxis, stepFromSwipe, type Axis } from "../gestures/logswipe";

  let { date, onclose }: { date: string; onclose: () => void } = $props();

  const FLOWS: { id: Flow | null; key: string; label: string }[] = [
    { id: null, key: "none", label: "None" },
    { id: "spotting", key: "spotting", label: "Spotting" },
    { id: "light", key: "light", label: "Light" },
    { id: "medium", key: "medium", label: "Medium" },
    { id: "heavy", key: "heavy", label: "Heavy" },
  ];
  const LEVELS: { n: 1 | 2 | 3; label: string }[] = [
    { n: 1, label: "Mild" },
    { n: 2, label: "Moderate" },
    { n: 3, label: "Severe" },
  ];
  let changed = false;
  /** Built-in tags have a translated label. Custom tags are user text. */
  const tagText = (tg: { id: string; label: string }) => (app.customTags.some((c) => c.id === tg.id) ? tg.label : t(tg.label));

  // The day being edited. It starts at the date prop and moves with the arrows.
  let cur = $state(untrack(() => date));
  let flow = $state<Flow | null>(null);
  let tags = $state<string[]>([]);
  let intensity = $state<Record<string, 1 | 2 | 3>>({});
  /** Hidden categories that already hold a tag on the loaded day. They stay in the sheet. */
  let pinned = $state<string[]>([]);
  let bbt = $state<number | null>(null);
  let note = $state("");
  let saved = $state<"idle" | "saved" | "error">("idle");
  let closing = $state(false);
  let ready = $state(false);

  let sheet: HTMLElement;
  let scroller: HTMLElement;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let savedTimer: ReturnType<typeof setTimeout> | undefined;
  let dirty = false;

  const info = $derived(app.info(cur));
  const color = $derived(PHASE_COLOR[info.phase]);
  const title = $derived(fmtDay(cur, { weekday: "long", month: "long", day: "numeric" }));
  const sub = $derived.by(() => {
    if (cur === app.today) return t("Today");
    const n = Math.round((new Date(cur + "T12:00").getTime() - new Date(app.today + "T12:00").getTime()) / 86_400_000);
    if (n === -1) return t("Yesterday");
    if (n === 1) return t("Tomorrow");
    return n < 0 ? t("{n} days ago", { n: Math.abs(n) }) : t("In {n} days", { n });
  });
  const hiddenIds = $derived(hiddenCategoryIds(app.extra<string[]>("hiddenCategories")));
  const visible = $derived(
    CATEGORIES.filter((c) => (!c.modes || c.modes.includes(app.settings.mode)) && (!hiddenIds.includes(c.id) || pinned.includes(c.id))),
  );
  function pinnedFor(ids: string[]): string[] {
    return CATEGORIES.filter((c) => {
      const own = new Set(c.tags.map((x) => x.id));
      return ids.some((id) => own.has(id) || app.customTags.some((x) => x.id === id && x.category === c.id));
    }).map((c) => c.id);
  }

  function load(d: string) {
    const e = app.days[d];
    flow = e?.flow ?? null;
    tags = e ? [...e.tags] : [];
    intensity = e?.intensity ? { ...e.intensity } : {};
    pinned = pinnedFor(tags);
    bbt = e?.bbt ?? null;
    note = e?.note ?? "";
  }
  untrack(() => load(cur));

  async function persist() {
    clearTimeout(timer);
    dirty = false;
    try {
      await app.saveDay({
        date: cur,
        flow: flow ?? undefined,
        tags: [...tags],
        intensity: Object.keys(intensity).some((k) => tags.includes(k)) ? Object.fromEntries(Object.entries(intensity).filter(([k]) => tags.includes(k))) : undefined,
        bbt: bbt ?? undefined,
        note: note.trim() || undefined,
        updatedAt: Date.now(),
      });
      saved = "saved";
      changed = true;
    } catch {
      saved = "error";
    }
    clearTimeout(savedTimer);
    if (saved === "saved") savedTimer = setTimeout(() => (saved = "idle"), 1800);
  }
  /** Text fields wait for a pause in typing. */
  function later() {
    dirty = true;
    clearTimeout(timer);
    timer = setTimeout(persist, 450);
  }
  async function flush() {
    if (dirty) await persist();
  }

  function setFlow(f: Flow | null) {
    flow = f;
    persist();
  }
  function toggle(id: string) {
    if (tags.includes(id)) {
      tags = tags.filter((x) => x !== id);
      const { [id]: _, ...rest } = intensity;
      intensity = rest;
    } else {
      tags = [...tags, id];
      if (isScaled(id, app.customTags)) intensity = { ...intensity, [id]: 1 };
    }
    persist();
  }
  function setLevel(id: string, n: 1 | 2 | 3) {
    intensity = { ...intensity, [id]: n };
    persist();
  }
  function setBbt(v: number | null) {
    bbt = v == null || Number.isNaN(v) ? null : Math.round(Math.min(45, Math.max(30, v)) * 10) / 10;
    later();
  }
  function stepBbt(delta: number) {
    setBbt(bbt == null ? 36.5 : bbt + delta);
    flush();
  }
  function onBbtInput(e: Event) {
    const raw = (e.currentTarget as HTMLInputElement).value;
    if (raw === "") { bbt = null; later(); return; }
    const v = parseFloat(raw);
    if (!Number.isNaN(v) && v >= 30 && v <= 45) { bbt = Math.round(v * 10) / 10; later(); }
  }

  async function go(n: number) {
    await flush();
    cur = addDays(cur, n);
    load(cur);
    saved = "idle";
    scroller?.scrollTo({ top: 0 });
  }

  // Horizontal swipe on the body moves to the previous or next day.
  let swipeX = $state(0);
  let swipeW = $state(360);
  let swiping = $state(false);
  let settling = $state(false);
  let sId = -1, sx = 0, sy = 0, st = 0, sAxis: Axis = null, sStep = 0;
  const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function buzz() {
    navigator.vibrate?.(8);
  }
  function swipeStart(e: PointerEvent) {
    if (e.pointerType === "mouse" || settling || adding) return;
    if (!e.isPrimary || sId !== -1) return;
    if ((e.target as HTMLElement).closest("input, textarea")) return;
    sId = e.pointerId;
    swipeW = scroller.clientWidth || 360;
    sx = e.clientX;
    sy = e.clientY;
    st = e.timeStamp;
    sAxis = null;
    sStep = 0;
  }
  function swipeMove(e: PointerEvent) {
    if (e.pointerId !== sId) return;
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    if (!sAxis) {
      sAxis = lockAxis(dx, dy);
      if (sAxis === "x") {
        swiping = true;
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      }
    }
    if (sAxis !== "x") return;
    const w = scroller.clientWidth;
    swipeX = follow(dx, w);
    const step = stepFromSwipe(dx, w, 0);
    if (step !== sStep) {
      if (step !== 0) buzz();
      sStep = step;
    }
  }
  async function swipeEnd(e: PointerEvent, cancelled = false) {
    if (e.pointerId !== sId) return;
    sId = -1;
    if (sAxis !== "x") return;
    sAxis = null;
    swiping = false;
    const w = scroller.clientWidth;
    const dx = e.clientX - sx;
    const step = cancelled ? 0 : stepFromSwipe(dx, w, dx / Math.max(1, e.timeStamp - st));
    if (step === 0) {
      swipeX = 0;
      return;
    }
    if (reduced()) {
      swipeX = 0;
      await go(step);
      return;
    }
    settling = true;
    swipeX = -step * w;
    await new Promise((r) => setTimeout(r, 150));
    await go(step);
    settling = false;
    swiping = true;
    swipeX = step * w * 0.35;
    await tick();
    await new Promise((r) => requestAnimationFrame(() => r(null)));
    swiping = false;
    swipeX = 0;
  }
  function swipeKey(e: KeyboardEvent) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return false;
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return false;
    if ((e.target as HTMLElement).closest?.("input, textarea")) return false;
    e.preventDefault();
    go(e.key === "ArrowRight" ? 1 : -1);
    return true;
  }

  // Custom tags
  let adding = $state<string | null>(null);
  let newLabel = $state("");
  async function startAdd(cat: string) {
    adding = cat;
    newLabel = "";
    await tick();
    sheet.querySelector<HTMLInputElement>(".addinput")?.focus();
  }
  async function commitAdd() {
    const cat = adding;
    const label = newLabel.trim();
    adding = null;
    if (!cat || !label) return;
    try {
      const made = await app.addCustomTag(label, cat);
      if (!tags.includes(made.id)) {
        tags = [...tags, made.id];
        if (isScaled(made.id, [made])) intensity = { ...intensity, [made.id]: 1 };
      }
      await persist();
    } catch {
      saved = "error";
    }
  }

  // Closing
  let dragY = $state(0);
  let dragging = $state(false);
  async function close() {
    if (closing) return;
    await flush();
    closing = true;
    if (changed) (app as { markLogged?: () => void }).markLogged?.();
    setTimeout(onclose, 240);
  }

  let startY = 0, startT = 0, lastY = 0, lastT = 0;
  function dragStart(e: PointerEvent) {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if ((e.target as HTMLElement).closest("button")) return;
    dragging = true;
    startY = lastY = e.clientY;
    startT = lastT = e.timeStamp;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function dragMove(e: PointerEvent) {
    if (!dragging) return;
    dragY = Math.max(0, e.clientY - startY);
    lastY = e.clientY;
    lastT = e.timeStamp;
  }
  function dragEnd(e: PointerEvent) {
    if (!dragging) return;
    dragging = false;
    const v = (e.clientY - startY) / Math.max(1, e.timeStamp - startT);
    if (dragY > 110 || (v > 0.6 && dragY > 30)) close();
    dragY = 0;
  }

  // Keyboard, focus trap and viewport
  const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  function onKey(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      if (adding) adding = null;
      else close();
      return;
    }
    if (swipeKey(e)) return;
    if (e.key !== "Tab") return;
    const els = [...sheet.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.offsetParent !== null);
    if (!els.length) return;
    const first = els[0], last = els[els.length - 1];
    const active = document.activeElement;
    if (!sheet.contains(active)) { e.preventDefault(); first.focus(); }
    else if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
  }

  let kb = $state(0);
  let vvh = $state(0);
  onMount(() => {
    const prevFocus = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const vv = window.visualViewport;
    const sync = () => {
      vvh = vv ? vv.height : window.innerHeight;
      kb = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
    };
    sync();
    vv?.addEventListener("resize", sync);
    vv?.addEventListener("scroll", sync);
    document.addEventListener("keydown", onKey, true);
    requestAnimationFrame(() => { ready = true; });
    sheet.focus({ preventScroll: true });
    return () => {
      vv?.removeEventListener("resize", sync);
      vv?.removeEventListener("scroll", sync);
      document.removeEventListener("keydown", onKey, true);
      document.body.style.overflow = prevOverflow;
      clearTimeout(savedTimer);
      if (dirty) persist();
      prevFocus?.focus?.({ preventScroll: true });
    };
  });

  function onFocusIn(e: FocusEvent) {
    const el = e.target as HTMLElement;
    if (el.matches("input, textarea")) setTimeout(() => el.scrollIntoView({ block: "center", behavior: "smooth" }), 280);
  }
</script>

<div class="backdrop" class:open={ready && !closing} onpointerdown={close} role="presentation"></div>

<div
  class="sheet"
  class:open={ready && !closing}
  class:dragging
  bind:this={sheet}
  role="dialog"
  aria-modal="true"
  aria-label={t("Log {title}", { title })}
  tabindex="-1"
  onfocusin={onFocusIn}
  style:--c={color}
  style:--kb="{kb}px"
  style:--vvh={vvh ? vvh + "px" : "100dvh"}
  style:transform={dragY ? "translateY(" + dragY + "px)" : undefined}
>
  <Glass strong radius="var(--r-l) var(--r-l) 0 0" pad="0">
    <div class="field" aria-hidden="true"></div>
    <div class="col">
      <header
        class="head"
        role="presentation"
        onpointerdown={dragStart}
        onpointermove={dragMove}
        onpointerup={dragEnd}
        onpointercancel={dragEnd}
      >
        <div class="top">
          <div class="grip" aria-hidden="true"></div>
          <button class="closebtn" onclick={close} aria-label={t("Close")}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
          </button>
        </div>
        <div class="nav">
          <button class="arrow" onclick={() => go(-1)} aria-label={t("Previous day")}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7" /></svg>
          </button>
          <div class="when">
            <h2 class="display">{title}</h2>
            <p>{sub}</p>
          </div>
          <button class="arrow" onclick={() => go(1)} aria-label={t("Next day")}>
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7" /></svg>
          </button>
        </div>
        <div class="status" role="status" aria-live="polite">
          {#if saved === "saved"}
            <span class="ok"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>{t("Saved")}</span>
          {:else if saved === "error"}
            <span class="err">{t("Could not save")}</span>
          {/if}
        </div>
      </header>

      <div
        class="scroll"
        role="presentation"
        class:swiping
        class:settling
        bind:this={scroller}
        style:transform={swipeX ? "translateX(" + swipeX + "px)" : undefined}
        style:opacity={swipeX ? Math.max(0.35, 1 - Math.abs(swipeX) / swipeW) : undefined}
        onpointerdown={swipeStart}
        onpointermove={swipeMove}
        onpointerup={swipeEnd}
        onpointercancel={(e) => swipeEnd(e, true)}
      >
        <section aria-labelledby="flow-h">
          <h3 id="flow-h">{t("Flow")}</h3>
          <div class="flows" role="group" aria-labelledby="flow-h">
            {#each FLOWS as f (f.label)}
              {@const on = (flow ?? null) === f.id}
              <button class="flow" class:on aria-pressed={on} onclick={() => setFlow(f.id)}>
                <svg class="ico" viewBox="0 0 24 24" width="32" height="32" fill="none" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  {#each FLOW_ICONS[f.key] as d}<path class="outline" {d} />{/each}
                </svg>
                <span>{t(f.label)}</span>
              </button>
            {/each}
          </div>
        </section>

        {#each visible as cat (cat.id)}
          {@const custom = app.customTags.filter((x) => x.category === cat.id)}
          {@const all = [...cat.tags, ...custom]}
          {@const levelled = all.filter((x) => tags.includes(x.id) && isScaled(x.id, app.customTags))}
          <section aria-labelledby="cat-{cat.id}">
            <div class="sechead">
              <h3 id="cat-{cat.id}">
                <svg class="catico" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  {#each CATEGORY_ICONS[cat.id] ?? DEFAULT_ICON as d}<path {d} />{/each}
                </svg>
                {t(cat.label)}
              </h3>
              {#if adding !== cat.id}
                <button class="addtag" onclick={() => startAdd(cat.id)} aria-label={t("Add tag in {cat}", { cat: t(cat.label) })}>
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                  {t("Add tag")}
                </button>
              {/if}
            </div>
            <div class="chips" role="group" aria-labelledby="cat-{cat.id}">
              {#each all as tg (tg.id)}
                {@const on = tags.includes(tg.id)}
                {@const lv = intensity[tg.id] ?? 0}
                <button class="chip" class:on aria-pressed={on} onclick={() => toggle(tg.id)}>
                  {tagText(tg)}
                  {#if on && lv}<span class="dots" aria-hidden="true">{#each [1, 2, 3] as n}<i class:full={n <= lv}></i>{/each}</span>{/if}
                </button>
              {/each}
              {#if adding === cat.id}
                <form class="addform" onsubmit={(e) => { e.preventDefault(); commitAdd(); }}>
                  <input
                    class="addinput"
                    bind:value={newLabel}
                    maxlength="30"
                    placeholder={t("Name your tag")}
                    aria-label={t("New tag in {cat}", { cat: t(cat.label) })}
                    autocomplete="off"
                    enterkeyhint="done"
                  />
                  <button class="chip on" type="submit" disabled={!newLabel.trim()}>{t("Add")}</button>
                </form>
              {/if}
            </div>
            {#each levelled as tg (tg.id)}
              {@const lv = intensity[tg.id] ?? 0}
              <div class="level" role="group" aria-label={t("Intensity of {tag}", { tag: tagText(tg) })}>
                <span class="lname">{tagText(tg)}</span>
                <div class="seg">
                  {#each LEVELS as l (l.n)}
                    <button class="segbtn" class:on={lv === l.n} aria-pressed={lv === l.n} onclick={() => setLevel(tg.id, l.n)}>{t(l.label)}</button>
                  {/each}
                </div>
              </div>
            {/each}
          </section>
        {/each}

        <section aria-labelledby="bbt-h">
          <h3 id="bbt-h">{t("Temperature and note")}</h3>
          <div class="bbt">
            <button class="step" onclick={() => stepBbt(-0.1)} aria-label={t("Lower temperature by 0.1")}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M5 12h14" /></svg>
            </button>
            <label class="temp">
              <span class="sr">{t("Basal body temperature in °C")}</span>
              <input
                type="number"
                inputmode="decimal"
                step="0.1"
                min="30"
                max="45"
                placeholder="36.5"
                value={bbt ?? ""}
                oninput={onBbtInput}
                onblur={flush}
              />
              <span class="unit" aria-hidden="true">°C</span>
            </label>
            <button class="step" onclick={() => stepBbt(0.1)} aria-label={t("Raise temperature by 0.1")}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            </button>
          </div>
          <label class="notebox">
            <span class="sr">{t("Note")}</span>
            <textarea
              rows="3"
              placeholder={t("Anything worth remembering about this day")}
              bind:value={note}
              oninput={later}
              onblur={flush}
            ></textarea>
          </label>
        </section>
        <div class="end"></div>
      </div>
      <Glass strong radius="0" pad="12px 20px calc(12px + var(--safe-bottom))" class="foot">
        <button class="done" onclick={close}>{t("Done")}</button>
      </Glass>
    </div>
  </Glass>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 100;
    background: var(--backdrop);
    opacity: 0;
    transition: opacity 0.25s ease;
  }
  .backdrop.open { opacity: 1; }

  .sheet {
    position: fixed;
    z-index: 101;
    left: 0;
    right: 0;
    bottom: var(--kb, 0px);
    margin: 0 auto;
    width: min(100%, 560px);
    transform: translateY(105%);
    transition: transform 0.38s cubic-bezier(0.22, 1, 0.36, 1);
    outline: none;
  }
  .sheet.open { transform: translateY(0); }
  .sheet:not(.open) { transition-duration: 0.24s; transition-timing-function: ease-in; }
  .sheet.dragging { transition: none; }

  .field {
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    overflow: hidden;
    pointer-events: none;
    background:
      linear-gradient(rgba(var(--sheet-rgb), var(--sheet-a)), rgba(var(--sheet-rgb), var(--sheet-a))),
      radial-gradient(120% 60% at 15% 0%, color-mix(in srgb, var(--c) 34%, transparent), transparent 70%),
      radial-gradient(90% 50% at 100% 100%, color-mix(in srgb, var(--bloom) 16%, transparent), transparent 70%);
  }

  .col {
    display: flex;
    flex-direction: column;
    max-height: min(calc(var(--vvh) - var(--safe-top) - 12px), 92dvh);
  }

  .head {
    flex: none;
    padding: 8px 12px 6px;
    touch-action: none;
    cursor: grab;
    user-select: none;
    -webkit-user-select: none;
  }
  .grip {
    width: 42px;
    height: 5px;
    margin: 2px auto 6px;
    border-radius: 3px;
    background: rgba(var(--wh), 0.34);
  }
  .nav { display: flex; align-items: center; gap: 4px; }
  .when { flex: 1; min-width: 0; text-align: center; }
  h2 { margin: 0; font-size: 1.45rem; font-weight: 500; line-height: 1.15; }
  .when p { margin: 2px 0 0; font-size: 0.85rem; color: var(--text-2); }
  .arrow, .step {
    flex: none;
    width: 44px;
    height: 44px;
    display: grid;
    place-items: center;
    border: 0;
    border-radius: 50%;
    background: rgba(var(--wh), 0.08);
    color: var(--text);
    cursor: pointer;
    transition: background 0.2s, transform 0.15s;
  }
  .arrow:hover, .step:hover { background: rgba(var(--wh), 0.15); }
  .arrow:active, .step:active { transform: scale(0.92); }

  .status { height: 18px; text-align: center; font-size: 0.8rem; color: var(--text-3); }
  .ok, .err { display: inline-flex; align-items: center; gap: 5px; animation: fade 0.3s ease; }
  .ok { color: var(--mint-t); }
  .err { color: var(--bloom-t); }
  @keyframes fade { from { opacity: 0; transform: translateY(3px); } }

  .scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
    padding: 4px 18px 0;
    touch-action: pan-y;
    transition: transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.28s ease;
  }
  .scroll.swiping { transition: none; }
  .scroll.settling { transition: transform 0.15s ease-in, opacity 0.15s ease-in; }
  section { padding: 12px 0 6px; }
  h3 { margin: 0 0 10px; font-size: 0.9rem; font-weight: 600; color: var(--text-2); letter-spacing: 0.01em; }
  .end { height: 12px; }
  .top { position: relative; display: flex; justify-content: center; align-items: center; height: 44px; }
  .top .grip { margin: 0; }
  .closebtn {
    position: absolute; right: 0; top: 0;
    width: 44px; height: 44px; display: grid; place-items: center;
    border: 0; border-radius: 50%; background: rgba(var(--wh), 0.08);
    color: var(--text); cursor: pointer; transition: background 0.2s, transform 0.15s;
  }
  .closebtn:hover { background: rgba(var(--wh), 0.15); }
  .closebtn:active { transform: scale(0.92); }
  .sechead { display: flex; align-items: center; justify-content: space-between; min-height: 44px; margin-bottom: 2px; }
  .sechead h3 { margin: 0; display: inline-flex; align-items: center; gap: 8px; }
  .catico { flex: none; color: var(--c); }
  .addtag {
    min-height: 44px; padding: 0 4px 0 12px; display: inline-flex; align-items: center; gap: 5px;
    border: 0; background: transparent; color: var(--text-2); font-size: 13px; cursor: pointer;
  }
  .addtag:hover { color: var(--text); }
  :global(.foot) { flex: none; }
  .done {
    width: 100%; min-height: 48px; border: 0; border-radius: var(--r-m);
    background: var(--bloom); color: var(--on-fill); font-size: 1rem; font-weight: 600; cursor: pointer;
    transition: transform 0.15s;
  }
  .done:active { transform: scale(0.98); }

  /* Flow */
  .flows { display: grid; grid-template-columns: repeat(5, minmax(0, 64px)); justify-content: space-between; gap: 6px; }
  .flow {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    gap: 4px;
    height: 78px;
    padding: 9px 2px 0;
    border: 1px solid rgba(var(--wh), 0.1);
    border-radius: var(--r-s);
    background: rgba(var(--wh), 0.05);
    color: var(--text-2);
    font-size: 0.72rem;
    cursor: pointer;
    transition: background 0.2s, border-color 0.2s, transform 0.15s, color 0.2s;
  }
  .flow span { max-width: 100%; hyphens: auto; overflow-wrap: break-word; line-height: 1.2; }
  .flow:active { transform: scale(0.94); }
  .flow.on { color: var(--text); border-color: var(--glass-edge); background: var(--glass-fill-strong); }
  .flow .outline { stroke: rgba(var(--wh), 0.55); transition: stroke 0.2s; }
  .flow.on .outline { stroke: var(--bloom-t); }
  .flow:first-child.on .outline { stroke: var(--text); }
  
  /* Chips */
  .chips { display: flex; flex-wrap: wrap; gap: 8px; }
  .chip {
    min-height: 44px;
    padding: 0 16px;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border: 1px solid rgba(var(--wh), 0.14);
    border-radius: 999px;
    background: rgba(var(--wh), 0.06);
    color: var(--text);
    font-size: 0.95rem;
    cursor: pointer;
    transition: background 0.2s, border-color 0.2s, transform 0.15s, box-shadow 0.25s;
  }
  .chip:active { transform: scale(0.95); }
  .chip.on {
    border-color: color-mix(in srgb, var(--c) 80%, white 10%);
    background: color-mix(in srgb, var(--c) 30%, rgba(var(--wh), 0.06));
    box-shadow: 0 6px 18px -8px var(--c), inset 0 1px 0 rgba(var(--wh), 0.22);
  }
    .chip:disabled { opacity: 0.45; cursor: default; }
  .dots { display: inline-flex; gap: 3px; }
  .dots i { width: 5px; height: 5px; border-radius: 50%; background: rgba(var(--wh), 0.28); }
  .dots i.full { background: var(--text); }
  .level { display: grid; gap: 6px; margin-top: 10px; }
  .lname { font-size: 0.82rem; color: var(--text-2); }
  .seg { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 4px; padding: 3px; border-radius: 999px; background: var(--field-2); border: 1px solid rgba(var(--wh), 0.1); }
  .segbtn {
    min-height: 44px; padding: 0 6px; border: 0; border-radius: 999px; background: transparent;
    color: var(--text-2); font: inherit; font-size: 0.9rem; cursor: pointer; transition: background 0.2s, color 0.2s;
  }
  .segbtn.on { background: color-mix(in srgb, var(--c) 40%, rgba(var(--wh), 0.08)); color: var(--text); font-weight: 600; }
  .addform { display: inline-flex; gap: 8px; flex: 1 1 220px; }
  .addinput {
    flex: 1;
    min-width: 0;
    min-height: 44px;
    padding: 0 16px;
    border-radius: 999px;
    border: 1px solid var(--glass-edge);
    background: var(--field-1);
    color: var(--text);
    font: inherit;
    font-size: 16px;
  }

  /* Temperature and note */
  .bbt { display: flex; align-items: center; gap: 10px; margin-bottom: 12px; }
  .temp {
    flex: 1;
    position: relative;
    display: block;
  }
  .temp input {
    width: 100%;
    min-height: 44px;
    padding: 0 44px 0 16px;
    border-radius: var(--r-s);
    border: 1px solid rgba(var(--wh), 0.14);
    background: var(--field-2);
    color: var(--text);
    font-family: var(--font-display);
    font-size: 1.4rem;
    text-align: center;
    appearance: textfield;
    -moz-appearance: textfield;
  }
  .temp input::-webkit-inner-spin-button, .temp input::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
  .unit { position: absolute; right: 16px; top: 50%; transform: translateY(-50%); color: var(--text-3); pointer-events: none; }
  .notebox textarea {
    display: block;
    width: 100%;
    min-height: 88px;
    padding: 12px 14px;
    resize: none;
    border-radius: var(--r-s);
    border: 1px solid rgba(var(--wh), 0.14);
    background: var(--field-2);
    color: var(--text);
    font: inherit;
    font-size: 16px;
    line-height: 1.45;
  }
  input::placeholder, textarea::placeholder { color: var(--text-3); }
  .temp input:focus, .notebox textarea:focus, .addinput:focus { outline: none; border-color: var(--c); box-shadow: 0 0 0 3px color-mix(in srgb, var(--c) 30%, transparent); }
  .sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }

  /* Light theme: controls are translucent glass pills with a bright top edge. */
  :global(:root[data-theme="light"]) .chip,
  :global(:root[data-theme="light"]) .flow,
  :global(:root[data-theme="light"]) .arrow,
  :global(:root[data-theme="light"]) .step,
  :global(:root[data-theme="light"]) .closebtn { background: var(--pill-bg); }
  :global(:root[data-theme="light"]) .arrow:hover, :global(:root[data-theme="light"]) .step:hover,
  :global(:root[data-theme="light"]) .closebtn:hover { background: var(--glass-fill-strong); }
  :global(:root[data-theme="light"]) .arrow, :global(:root[data-theme="light"]) .step,
  :global(:root[data-theme="light"]) .closebtn { box-shadow: var(--glass-shadow-sm); }
  :global(:root[data-theme="light"]) .chip.on { background: color-mix(in srgb, var(--c) 34%, var(--pill-base)); }
  :global(:root[data-theme="light"]) .seg { background: var(--pill-base); }
  :global(:root[data-theme="light"]) .segbtn.on { background: color-mix(in srgb, var(--c) 40%, var(--pill-base)); }

  @media (max-width: 380px) {
    .scroll { padding-inline: 14px; }
    .flows { grid-template-columns: repeat(5, 1fr); gap: 4px; }
    .flow { font-size: 0.68rem; }
    h2 { font-size: 1.25rem; }
    .chip { padding: 0 13px; font-size: 0.9rem; }
  }
  @media (prefers-reduced-motion: reduce) {
    .sheet, .backdrop, .scroll { transition-duration: 0.01ms !important; }
  }
</style>
