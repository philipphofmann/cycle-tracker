<!-- Insights card for perimenopause mode. No props. Reads app state. -->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import { t } from "../i18n/index.svelte";
  import Glass from "../ui/Glass.svelte";
  import { periInfo, periSummary } from "./modes";

  const p = $derived(periInfo(app.cycles, app.periods.at(-1)?.start ?? null, app.days, app.today));
  const per = (n: number) => (n === 0 ? t("None") : t("{n} a month", { n }));
  const since = $derived(p.monthsSinceLast == null ? t("No period logged") : p.monthsSinceLast < 1 ? t("{n} days", { n: p.daysSinceLast ?? 0 }) : t("{n} months", { n: p.monthsSinceLast }));
</script>

<Glass aria-label={t("Perimenopause")}>
  <h3>{t("Perimenopause")}</h3>
  <p class="sum">{periSummary(p)}</p>
  <dl>
    <div><dt>{t("Since last period")}</dt><dd>{since}</dd></div>
    <div><dt>{t("Cycle length varies by")}</dt><dd>{p.variability == null ? t("Not enough data") : t("about {n} days", { n: p.variability })}</dd></div>
    <div><dt>{t("Longest jump between cycles")}</dt><dd>{p.maxJump == null ? t("Not enough data") : t("{n} days", { n: p.maxJump })}</dd></div>
    <div><dt>{t("Cycles over 60 days")}</dt><dd>{p.cycles ? t("{n} of the last {total}", { n: p.longCycles, total: p.cycles }) : t("Not enough data")}</dd></div>
    <div><dt>{t("Hot flashes")}</dt><dd>{per(p.perMonth.hotFlash)}</dd></div>
    <div><dt>{t("Night sweats")}</dt><dd>{per(p.perMonth.nightSweat)}</dd></div>
    <div><dt>{t("Other symptoms")}</dt><dd>{per(p.perMonth.peri)}</dd></div>
  </dl>
  <p class="note">{t("Symptom counts cover the last 90 days. This is information, not a diagnosis.")}</p>
</Glass>

<style>
  h3 { margin: 0 0 8px; font-size: 18px; font-weight: 680; }
  .sum { margin: 0 0 14px; color: var(--text); }
  dl { margin: 0; display: grid; gap: 2px; }
  dl div { display: flex; justify-content: space-between; gap: 16px; padding: 9px 0; border-top: 1px solid rgba(255, 255, 255, 0.08); }
  dt { color: var(--text-2); }
  dd { margin: 0; font-weight: 620; text-align: right; }
  .note { margin: 10px 0 0; font-size: 13px; color: var(--text-3); }
</style>
