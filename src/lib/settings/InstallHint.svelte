<!-- Shown on iPhone and iPad in a browser tab. Explains how to add the app to the Home Screen. -->
<script lang="ts">
  import { needsHomeScreenHint } from "./env";
  import { t } from "../i18n/index.svelte";
  const show = needsHomeScreenHint();
</script>

{#if show}
  <div class="install">
    <p><strong>{t("Add this app to your Home Screen.")}</strong> {t("Tap Share in Safari, choose Add to Home Screen, then open the app from its icon.")}</p>
    <p>{t("Data in the browser tab and in the Home Screen app are separate. Enter or import your data in the Home Screen app.")}</p>
  </div>
{/if}

<style>
  .install { display: grid; gap: 6px; padding: 14px 16px; border-radius: var(--r-m); background: var(--glass-fill); }
  p { margin: 0; font-size: 14px; color: var(--text-2); }
  strong { color: var(--text); font-weight: 600; }
</style>
