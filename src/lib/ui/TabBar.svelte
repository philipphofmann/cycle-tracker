<script lang="ts" module>
  export type Tab = "today" | "calendar" | "insights" | "settings";
</script>

<script lang="ts">
  import Glass from "./Glass.svelte";
  import { t } from "../i18n/index.svelte";
  let { tab = $bindable() }: { tab: Tab } = $props();
  const items: { id: Tab; label: string; icon: string }[] = [
    { id: "today", label: "Today", icon: "M12 3a9 9 0 1 0 9 9M12 7v5l3 2" },
    { id: "calendar", label: "Calendar", icon: "M4 7h16M4 7v12h16V7M8 3v4M16 3v4M8 12h2M14 12h2M8 16h2" },
    { id: "insights", label: "Insights", icon: "M4 20V10M10 20V4M16 20v-7M22 20H2" },
    { id: "settings", label: "You", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" },
  ];
</script>

<nav aria-label={t("Main")}>
  <Glass strong radius="999px" pad="6px">
    <div class="row">
      {#each items as it}
        <button class:on={tab === it.id} aria-current={tab === it.id ? "page" : undefined} onclick={() => (tab = it.id)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={it.icon} /></svg>
          <span>{t(it.label)}</span>
        </button>
      {/each}
    </div>
  </Glass>
</nav>

<style>
  nav { position: fixed; left: 50%; transform: translateX(-50%); bottom: calc(var(--safe-bottom) + 14px); width: min(92vw, 420px); z-index: 10; }
  nav :global(.glass) { background: linear-gradient(160deg, rgba(60,40,80,0.55), rgba(30,18,44,0.7)); }
  .row { display: grid; grid-template-columns: repeat(4, 1fr); }
  button {
    display: grid; justify-items: center; gap: 2px; padding: 8px 4px 6px;
    background: none; border: 0; border-radius: 999px; color: var(--text-3); cursor: pointer;
    font-size: 11.5px; font-weight: 560; transition: color 0.2s, background 0.25s;
  }
  button.on { color: var(--text); background: rgba(255,255,255,0.12); }
  svg { width: 23px; height: 23px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
</style>
