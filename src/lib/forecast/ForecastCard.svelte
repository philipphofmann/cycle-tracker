<!--
  "Coming up" card for the Today screen. No props.
  Lists symptoms that recur at the same cycle days. Shows nothing without enough history.
-->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import { t } from "../i18n/index.svelte";
  import Glass from "../ui/Glass.svelte";
  import { PHASE_COLOR } from "../ui/phase";
  import { forecast, lineText } from "./forecast";

  const pregnant = $derived(app.settings.mode === "pregnancy" && !!app.extra("pregnancy"));
  const result = $derived(
    pregnant ? null : forecast(Object.values(app.days), app.periods, app.today, app.predictions[0]?.start ?? null),
  );
</script>

{#if result && result.lines.length > 0}
  <Glass class="forecast">
    <h2 class="display">{t("Coming up")}</h2>
    <ul>
      {#each result.lines as line (line.date)}
        <li>
          <i style:background={PHASE_COLOR[app.info(line.date).phase]} style:color={PHASE_COLOR[app.info(line.date).phase]} aria-hidden="true"></i>
          <span>{lineText(line, app.customTags)}</span>
        </li>
      {/each}
    </ul>
    <p class="basis">{t("Based on your last {n} cycles.", { n: result.cycles })}</p>
  </Glass>
{/if}

<style>
  h2 { margin: 0 0 8px; font-size: 15px; font-weight: 600; color: var(--text-2); }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
  li { display: flex; align-items: center; gap: 10px; font-size: 15px; color: var(--text); }
  i { flex: none; width: 8px; height: 8px; border-radius: 50%; box-shadow: 0 0 8px currentColor; }
  .basis { margin: 10px 0 0; font-size: 12px; color: var(--text-3); }
</style>
