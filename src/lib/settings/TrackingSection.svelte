<!--
  Tracking options for the You screen. No props.
  Each category has a switch. A hidden category does not show in the log sheet unless the day already has one of its tags.
-->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import { CATEGORIES, hiddenCategoryIds } from "../core/tags";
  import { CATEGORY_ICONS, DEFAULT_ICON } from "../ui/icons";
  import { t } from "../i18n/index.svelte";
  import Glass from "../ui/Glass.svelte";
  import "../settings/form.css";

  const hidden = $derived(hiddenCategoryIds(app.extra<string[]>("hiddenCategories")));
  const shown = $derived(CATEGORIES.filter((c) => !hidden.includes(c.id)).length);

  async function flip(id: string) {
    const next = hidden.includes(id) ? hidden.filter((h) => h !== id) : [...hidden, id];
    await app.setExtra("hiddenCategories", next);
  }
</script>

<Glass pad="0">
  <details class="s-fold ts-fold">
    <summary><span class="t">{t("Tracking options")}</span><span class="st">{t("{n} of {total} shown", { n: shown, total: CATEGORIES.length })}</span></summary>
    <div class="s-body ts">
      <p class="s-hint">{t("Choose which categories appear when you log a day. Tags you already logged stay in your history.")}</p>
      <ul class="ts-list">
        {#each CATEGORIES as c (c.id)}
          {@const on = !hidden.includes(c.id)}
          <li>
            <button class="ts-row" role="switch" aria-checked={on} onclick={() => flip(c.id)}>
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                {#each CATEGORY_ICONS[c.id] ?? DEFAULT_ICON as d}<path {d} />{/each}
              </svg>
              <span class="ts-name">{t(c.label)}</span>
              <span class="ts-sw" class:on aria-hidden="true"></span>
            </button>
          </li>
        {/each}
      </ul>
    </div>
  </details>
</Glass>

<style>
  .ts-fold { border-radius: var(--r-m); }
  .ts-fold > summary { border-radius: var(--r-m); }
  .ts-fold[open] > summary { border-radius: var(--r-m) var(--r-m) 0 0; }
  .ts-list { list-style: none; margin: 0; padding: 0; display: grid; }
  .ts-row {
    width: 100%; min-height: 48px; display: flex; align-items: center; gap: 12px; padding: 0 2px;
    border: 0; background: none; color: var(--text); font: inherit; cursor: pointer; text-align: left;
  }
  .ts-row svg { flex: none; color: var(--text-2); }
  .ts-name { flex: 1; min-width: 0; }
  .ts-sw {
    flex: none; position: relative; width: 46px; height: 28px; border-radius: 999px;
    background: rgba(var(--wh), 0.14); transition: background 0.2s;
  }
  .ts-sw::after {
    content: ""; position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 50%;
    background: var(--text); transition: transform 0.2s;
  }
  .ts-sw.on { background: var(--mint); }
  .ts-sw.on::after { transform: translateX(18px); background: var(--on-fill); }
  @media (prefers-reduced-motion: reduce) { .ts-sw, .ts-sw::after { transition: none; } }
</style>
