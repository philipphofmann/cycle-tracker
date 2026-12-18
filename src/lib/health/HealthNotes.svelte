<!--
  Cycle health notes card for Insights. No props.
  Checks the last completed cycles against published ranges. It never diagnoses.
-->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import Glass from "../ui/Glass.svelte";
  import { checkHealth } from "./health";
  import { t } from "../i18n/index.svelte";

  const result = $derived(
    checkHealth({
      entries: Object.values(app.days),
      cycles: app.cycles,
      periods: app.periods,
      excluded: app.extra<string[]>("excludedCycles") ?? [],
      today: app.today,
      mode: app.settings.mode,
      pregnant: app.settings.mode === "pregnancy" && !!app.extra("pregnancy"),
    }),
  );
</script>

{#if result.status !== "hidden"}
  <Glass class="health" aria-labelledby="health-h">
    <h2 id="health-h" class="display">{t("Cycle notes")}</h2>
    {#if result.status === "needs-more"}
      <p>{result.text}</p>
    {:else if result.status === "ok"}
      <p class="ok"><i aria-hidden="true"></i>{result.line}</p>
      <p class="basis">{t("Based on your last {n} cycles.", { n: result.checked })}</p>
    {:else}
      <ul>
        {#each result.notes as note (note.id)}
          <li>
            <i aria-hidden="true"></i>
            <div>
              <h3>{note.title}</h3>
              <p>{note.text}</p>
              <p class="doc">{note.doctor}</p>
            </div>
          </li>
        {/each}
      </ul>
      <p class="basis">{t("Based on your last {n} cycles. These notes compare numbers with common ranges. They are not a diagnosis.", { n: result.checked })}</p>
    {/if}
    {#if result.status !== "needs-more" && result.adapted}<p class="basis">{result.adapted}</p>{/if}
  </Glass>
{/if}

<style>
  h2 { margin: 0 0 10px; font-size: 15px; font-weight: 600; color: var(--text-2); }
  h3 { margin: 0 0 2px; font-size: 15px; font-weight: 600; color: var(--text); }
  p { margin: 0; font-size: 14px; line-height: 1.45; color: var(--text-2); }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 16px; }
  li { display: flex; gap: 12px; align-items: flex-start; }
  li i { margin-top: 6px; --c: var(--bloom); }
  .ok { display: flex; align-items: center; gap: 10px; font-size: 15px; color: var(--text); }
  .ok i { --c: var(--mint); }
  i { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--c); color: var(--c); box-shadow: 0 0 8px currentColor; }
  .doc { margin-top: 6px; color: var(--text-3); }
  .basis { margin-top: 12px; font-size: 12px; color: var(--text-3); }
</style>
