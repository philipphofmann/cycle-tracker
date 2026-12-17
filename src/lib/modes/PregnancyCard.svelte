<!-- Today card for pregnancy mode. No props. Renders nothing until a pregnancy is saved with PregnancySetup. -->
<script lang="ts">
  import { app } from "../state/app.svelte";
  import Glass from "../ui/Glass.svelte";
  import { isPregnancy, pregnancyInfo } from "./modes";

  const saved = $derived(app.extra<unknown>("pregnancy"));
  const info = $derived(isPregnancy(saved) ? pregnancyInfo(saved.lmp, app.today) : null);
  const R = 52, C = 2 * Math.PI * R;
  const nice = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  const ordinal = ["first", "second", "third"];
</script>

{#if info}
  <Glass class="pc" aria-label="Pregnancy">
    <div class="row">
      <svg viewBox="0 0 120 120" width="116" height="116" role="img" aria-label="{Math.round(info.progress * 100)} percent of the pregnancy">
        <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="9" />
        <circle cx="60" cy="60" r={R} fill="none" stroke="var(--bloom-soft)" stroke-width="9" stroke-linecap="round"
          stroke-dasharray={C} stroke-dashoffset={C * (1 - info.progress)} transform="rotate(-90 60 60)" />
        <text x="60" y="58" text-anchor="middle" class="display big">{info.week}</text>
        <text x="60" y="78" text-anchor="middle" class="small">weeks</text>
      </svg>
      <div class="txt">
        <div class="head">Week {info.week}, day {info.day}</div>
        <div class="sub">{ordinal[info.trimester - 1][0].toUpperCase() + ordinal[info.trimester - 1].slice(1)} trimester</div>
        <div class="due">Due {nice(info.dueDate)}</div>
        <div class="left">
          {#if info.daysLeft > 0}{info.daysLeft} {info.daysLeft === 1 ? "day" : "days"} to go
          {:else if info.daysLeft === 0}Due today
          {:else}{-info.daysLeft} {info.daysLeft === -1 ? "day" : "days"} past the due date{/if}
        </div>
      </div>
    </div>
    <p class="note">The due date is an estimate from your last period. An ultrasound can refine it.</p>
  </Glass>
{/if}

<style>
  .row { display: flex; align-items: center; gap: 18px; }
  svg { flex: none; }
  .big { font-size: 34px; fill: var(--text); }
  .small { font-size: 12px; fill: var(--text-2); font-family: var(--font-ui); }
  .head { font-size: 20px; font-weight: 680; }
  .sub { color: var(--bloom-soft); font-weight: 600; margin-top: 2px; }
  .due { margin-top: 8px; color: var(--text); }
  .left { color: var(--text-2); font-size: 14px; }
  .note { margin: 12px 0 0; font-size: 13px; color: var(--text-3); }
</style>
