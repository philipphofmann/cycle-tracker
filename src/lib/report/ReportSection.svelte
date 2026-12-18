<!-- Entry point for the You screen. Opens the doctor report. -->
<script lang="ts">
  import Glass from "../ui/Glass.svelte";
  import { t } from "../i18n/index.svelte";
  import "../settings/form.css";
  import ReportView from "./ReportView.svelte";

  let open = $state(false);
</script>

<Glass>
  <div class="box">
    <h3>{t("Doctor report")}</h3>
    <p class="s-hint">{t("A one-page summary of your cycles, symptoms and notes. Print it or save it as a PDF.")}</p>
    <button class="s-btn" onclick={() => (open = true)}>{t("Create doctor report")}</button>
  </div>
</Glass>

{#if open}<ReportView onclose={() => (open = false)} />{/if}

<style>
  .box { display: grid; gap: 10px; }
  h3 { margin: 0; font-size: 17px; font-weight: 650; }
</style>
