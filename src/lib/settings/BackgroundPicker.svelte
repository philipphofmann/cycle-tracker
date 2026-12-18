<!-- Round swatches that pick the app background. Each swatch previews its glow. -->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import { t } from "../i18n/index.svelte";
  import { BACKGROUNDS, parseBg } from "../ui/background";

  const current = $derived(parseBg(app.extra("bg")));

  function pick(id: string) { if (id !== current) app.setExtra("bg", id); }

  function key(e: KeyboardEvent, i: number) {
    const step = e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = BACKGROUNDS[(i + step + BACKGROUNDS.length) % BACKGROUNDS.length];
    pick(next.id);
    (e.currentTarget as HTMLElement).parentElement?.querySelector<HTMLElement>(`[data-id="${next.id}"]`)?.focus();
  }
</script>

<div class="picker" role="radiogroup" aria-label={t("Background")}>
  {#each BACKGROUNDS as b, i}
    <button type="button" role="radio" aria-checked={current === b.id} tabindex={current === b.id ? 0 : -1} data-id={b.id} class="opt" class:on={current === b.id} onclick={() => pick(b.id)} onkeydown={(e) => key(e, i)}>
      <span class="sw" data-bg-preview={b.id}></span>
      <span class="name">{t(b.label)}</span>
    </button>
  {/each}
</div>

<style>
  .picker { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 8px; }
  .opt { display: grid; justify-items: center; gap: 6px; padding: 2px 0; background: none; border: 0; cursor: pointer; min-height: 44px; color: var(--text-2); }
  .sw { width: 48px; height: 48px; border-radius: 50%; border: 1px solid rgba(255,255,255,0.22); position: relative;
    background:
      radial-gradient(circle at 22% 20%, color-mix(in srgb, var(--g1) var(--o1), transparent), transparent 70%),
      radial-gradient(circle at 85% 40%, color-mix(in srgb, var(--g2) var(--o2), transparent), transparent 65%),
      radial-gradient(circle at 40% 95%, color-mix(in srgb, var(--g3) var(--o3), transparent), transparent 65%),
      var(--bb2, var(--ink)); }
  .opt.on .sw { box-shadow: 0 0 0 3px var(--ink), 0 0 0 5px var(--pearl); }
  .opt.on { color: var(--text); }
  .name { font-size: 13px; font-weight: 600; }
  .opt:focus-visible { outline: none; }
  .opt:focus-visible .sw { outline: 2px solid var(--pearl); outline-offset: 7px; }
</style>
