<!--
  Next birth control step for the Today screen. No props. It reads app.extra("contraception") and app.today.
  Shows nothing when no method is set. The pill has its own card.
-->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import { t, fmtDay } from "../i18n/index.svelte";
  import Glass from "../ui/Glass.svelte";
  import "../settings/form.css";
  import { EXTRA_KEY, METHODS, nextAction, parseConfig, type Action } from "./contraception";

  const cfg = $derived(parseConfig(app.extra(EXTRA_KEY)));
  const next = $derived(cfg ? nextAction(cfg, app.today) : null);
  const method = $derived(cfg ? t(METHODS.find((m) => m.id === cfg.method)?.label ?? "") : "");

  const date = (d: string) => fmtDay(d, { weekday: "short", day: "numeric", month: "short", year: "numeric" });
  const weekday = (d: string) => fmtDay(d, { weekday: "long" });

  /** Text for a step. Within a week the text names the weekday. */
  function line(a: Action): string {
    const n = a.inDays;
    const on = n >= 2 && n <= 6 ? weekday(a.date) : date(a.date);
    const v = { n, date: on };
    switch (a.kind) {
      case "ring-out": return n === 0 ? t("Take your ring out today") : n === 1 ? t("Ring out tomorrow") : t("Ring out in {n} days", v);
      case "ring-in": return n === 0 ? t("Put in a new ring today") : n === 1 ? t("Put in a new ring tomorrow") : t("Put in a new ring in {n} days", v);
      case "ring-change": return n === 0 ? t("Change your ring today") : n === 1 ? t("Change your ring tomorrow") : t("Change your ring in {n} days", v);
      case "patch-change": return n === 0 ? t("Change your patch today") : n === 1 ? t("Change your patch tomorrow") : t("Change your patch on {date}", v);
      case "patch-off": return n === 0 ? t("Take off your patch today") : n === 1 ? t("Take off your patch tomorrow") : t("Take off your patch on {date}", v);
      case "patch-on": return n === 0 ? t("Put on a new patch today") : n === 1 ? t("Put on a new patch tomorrow") : t("Put on a new patch on {date}", v);
      case "injection":
        return n < 0 ? t("Injection was due on {date}", { date: date(a.date) }) : n === 0 ? t("Injection due today") : n === 1 ? t("Injection due tomorrow") : t("Injection due on {date}", v);
      case "check":
        return n === 0 ? t("IUD check-up today") : n === 1 ? t("IUD check-up tomorrow") : t("IUD check-up on {date}", v);
      case "replace": {
        const d = date(a.date);
        if (cfg?.method === "implant") return n < 0 ? t("Implant replacement was planned for {date}", { date: d }) : n === 0 ? t("Replace your implant today") : t("Replace your implant on {date}", { date: d });
        return n < 0 ? t("IUD replacement was planned for {date}", { date: d }) : n === 0 ? t("Replace your IUD today") : t("Replace your IUD on {date}", { date: d });
      }
    }
  }

  let busy = $state(false);
  async function injected() {
    if (!cfg || busy) return;
    busy = true;
    try { await app.setExtra(EXTRA_KEY, { ...$state.snapshot(cfg), start: app.today }); }
    finally { busy = false; }
  }
</script>

{#if cfg && next}
  <Glass class="bc" aria-label={t("Birth control")}>
    <div class="head">
      <span class="dot" class:late={next.inDays < 0} aria-hidden="true"></span>
      <div>
        <h3>{line(next)}</h3>
        <p class="s-hint">{method}</p>
      </div>
    </div>
    {#if cfg.method === "injection" && next.inDays <= 14}
      <button type="button" class="s-btn" disabled={busy} onclick={injected}>{t("I had my injection today")}</button>
    {/if}
  </Glass>
{/if}

<style>
  :global(.bc) { display: grid; gap: 12px; }
  .head { display: flex; gap: 12px; align-items: flex-start; }
  h3 { margin: 0; font-size: 18px; font-weight: 650; }
  .head p { margin: 2px 0 0; }
  .dot { flex: none; width: 10px; height: 10px; margin-top: 7px; border-radius: 50%; background: var(--iris); box-shadow: 0 0 8px var(--iris); }
  .dot.late { background: var(--apricot); box-shadow: 0 0 8px var(--apricot); }
</style>
