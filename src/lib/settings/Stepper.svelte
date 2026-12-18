<script lang="ts">
  import { t } from "../i18n/index.svelte";
  let { label, hint = "", value, min, max, step = 1, unit = "", onchange }:
    { label: string; hint?: string; value: number; min: number; max: number; step?: number; unit?: string; onchange: (v: number) => void } = $props();
  const set = (v: number) => onchange(Math.min(max, Math.max(min, v)));
</script>

<div class="row">
  <div class="txt">
    <span class="lbl">{label}</span>
    {#if hint}<span class="hint">{hint}</span>{/if}
  </div>
  <div class="step" role="group" aria-label={label}>
    <button type="button" aria-label={t("Decrease {label}", { label })} disabled={value <= min} onclick={() => set(value - step)}>&minus;</button>
    <output>{value}{unit ? " " + unit : ""}</output>
    <button type="button" aria-label={t("Increase {label}", { label })} disabled={value >= max} onclick={() => set(value + step)}>+</button>
  </div>
</div>

<style>
  .row { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 52px; }
  .txt { display: grid; gap: 2px; }
  .lbl { font-weight: 600; }
  .hint { font-size: 13px; color: var(--text-2); }
  .step { display: flex; align-items: center; gap: 4px; }
  output { min-width: 64px; text-align: center; font-variant-numeric: tabular-nums; font-weight: 600; }
  button {
    width: 44px; height: 44px; border-radius: 50%; border: 1px solid var(--glass-edge);
    background: var(--glass-fill-strong); color: var(--text); font-size: 22px; line-height: 1; cursor: pointer;
  }
  button:disabled { opacity: 0.35; cursor: default; }
  button:active:not(:disabled) { transform: scale(0.92); }
</style>
