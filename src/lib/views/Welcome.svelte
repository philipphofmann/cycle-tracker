<script lang="ts">
  import { app } from "../state/app.svelte";
  import { t } from "../i18n/index.svelte";
  import { APP_NAME } from "../brand";
  import { addDays, diffDays, today } from "../core/dates";
  import Glass from "../ui/Glass.svelte";
  import InstallHint from "../settings/InstallHint.svelte";
  import "../settings/form.css";
  import { TEST_HOST } from "../settings/env";
  import { demoEntries } from "../demo";
  import ImportGuide from "../import/ImportGuide.svelte";
  import type { ForeignImport } from "../import/index";

  const MIN_PASS = 8;
  const now = today();

  let step = $state(0);
  let pass = $state("");
  let pass2 = $state("");
  let lastStart = $state("");
  let cycleLen = $state("");
  let error = $state("");
  let busy = $state(false);
  let showImport = $state(false);
  let imported = $state<ForeignImport | null>(null);

  const titles = $derived([t("Your cycle stays with you"), t("Lock it if you like"), t("Where are you in your cycle")]);

  function next() {
    error = "";
    if (step === 1 && pass) {
      if (pass.length < MIN_PASS) return void (error = t("Use at least {n} characters.", { n: MIN_PASS }));
      if (pass !== pass2) return void (error = t("The two passphrases differ."));
    }
    if (step === 1 && imported) return void finish();
    step += 1;
  }

  async function startWithTestData() {
    busy = true;
    try { await app.addTestData(demoEntries()); }
    catch { error = t("The app could not add the test data. Try again."); busy = false; }
  }

  /** Keeps the parsed days and goes to the passphrase step. finish() saves them after the vault exists. */
  async function importFrom(f: ForeignImport) {
    imported = f;
    error = "";
    step = 1;
  }

  async function finish() {
    error = "";
    const len = cycleLen === "" ? null : Number(cycleLen);
    if (len !== null && (!Number.isInteger(len) || len < 20 || len > 45)) return void (error = t("Enter a cycle length between 20 and 45 days."));
    if (lastStart && (lastStart > now || diffDays(lastStart, now) > 365)) return void (error = t("Pick a day within the last year."));
    busy = true;
    try {
      await app.create(pass || undefined);
      if (imported) await app.importData({ days: imported.data.days, customTags: imported.data.customTags, settings: app.snapshot().settings }, "merge");
      if (len !== null) await app.updateSettings({ defaultCycleLength: len });
      if (lastStart) {
        const n = app.settings.defaultPeriodLength;
        for (let i = 0; i < n; i++) {
          const d = addDays(lastStart, i);
          if (d > now) break;
          await app.saveDay({ date: d, flow: "medium", tags: [], updatedAt: Date.now() });
        }
      }
    } catch {
      error = t("The app could not save your choices. Try again.");
      busy = false;
    }
  }
</script>

<div class="wrap">
  <header>
    <span class="brand">{APP_NAME}</span>
    <ol class="dots" aria-label={t("Step {n} of 3", { n: step + 1 })}>
      {#each [0, 1, 2] as i}<li class:on={i === step} class:past={i < step}></li>{/each}
    </ol>
  </header>

  {#key step}
    <section class="step">
      <h1 class="display">{titles[step]}</h1>

      {#if step === 0}
        <Glass pad="20px">
          <p class="lead">{t("Everything you log stays on this phone. The app sends nothing anywhere.")}</p>
          <ul>
            <li>{t("It has no account and no server.")}</li>
            <li>{t("It makes no network requests.")}</li>
            <li>{t("You hold the only copy. Save a backup file now and then.")}</li>
          </ul>
        </Glass>
        <InstallHint />
        {#if showImport}<Glass pad="16px"><ImportGuide onimport={importFrom} /></Glass>{/if}
      {:else if step === 1}
        {#if imported}
          <p class="s-ok" role="status">{imported.data.days.length === 1 ? t("1 day from {app} is ready. The app saves it when you continue.", { app: imported.source }) : t("{n} days from {app} are ready. The app saves them when you continue.", { n: imported.data.days.length, app: imported.source })}</p>
        {/if}
        <Glass>
          <p class="lead">{t("A passphrase is optional. With one, the app asks for it each time you open it.")}</p>
          <form class="stack" onsubmit={(e) => { e.preventDefault(); next(); }}>
            <label class="s-field"><span class="s-label">{t("Passphrase")}</span>
              <input class="s-input" type="password" autocomplete="new-password" bind:value={pass} placeholder={t("Leave empty to skip")} /></label>
            {#if pass}
              <label class="s-field"><span class="s-label">{t("Repeat passphrase")}</span>
                <input class="s-input" type="password" autocomplete="new-password" bind:value={pass2} /></label>
            {/if}
            <button hidden type="submit">{t("Continue")}</button>
          </form>
        </Glass>
        <Glass class="warn">
          <p><strong>{t("Nobody can recover a lost passphrase.")}</strong> {t("The app has no reset and no copy of it. If you forget it, your data is gone.")}</p>
        </Glass>
      {:else}
        <Glass>
          <p class="lead">{t("Both answers are optional. They give the first predictions a start.")}</p>
          <div class="stack">
            <label class="s-field"><span class="s-label">{t("First day of your last period")}</span>
              <input class="s-input" type="date" bind:value={lastStart} max={now} min={addDays(now, -365)} /></label>
            <label class="s-field"><span class="s-label">{t("Usual cycle length in days")}</span>
              <input class="s-input" type="number" inputmode="numeric" min="20" max="45" placeholder="28" bind:value={cycleLen} /></label>
          </div>
        </Glass>
      {/if}

      {#if error}<p class="s-err" role="alert">{error}</p>{/if}
    </section>
  {/key}

  <footer>
    {#if step < 2}
      <button class="s-btn primary block" disabled={busy} onclick={next}>
        {step === 1 ? (pass ? t("Set passphrase and continue") : t("Continue without passphrase")) : t("Continue")}
      </button>
    {:else}
      <button class="s-btn primary block" disabled={busy} onclick={finish}>{busy ? t("Preparing") : t("Start tracking")}</button>
    {/if}
    {#if step === 0 && !showImport}<button class="s-btn quiet block" disabled={busy} onclick={() => (showImport = true)}>{t("Import from another app")}</button>{/if}
    {#if step === 0 && TEST_HOST}<button class="s-btn block" disabled={busy} onclick={startWithTestData}>{t("Start with test data")}</button>{/if}
    {#if step > 0}<button class="s-btn quiet block" disabled={busy} onclick={() => { error = ""; step -= 1; }}>{t("Back")}</button>{/if}
  </footer>
</div>

<style>
  .wrap {
    min-height: 100dvh; max-width: 480px; margin: 0 auto; display: flex; flex-direction: column; gap: 22px;
    padding: calc(var(--safe-top) + 24px) 20px calc(var(--safe-bottom) + 24px);
  }
  header { display: flex; align-items: center; justify-content: space-between; }
  .brand { font-weight: 650; color: var(--text-2); letter-spacing: 0.01em; }
  .dots { display: flex; gap: 8px; margin: 0; padding: 0; list-style: none; }
  .dots li { width: 28px; height: 6px; border-radius: 3px; background: rgba(255,255,255,0.18); transition: background 0.3s; }
  .dots li.past { background: var(--iris); }
  .dots li.on { background: var(--bloom-soft); }
  .step { display: grid; gap: 16px; align-content: start; flex: 1; animation: rise 0.45s cubic-bezier(0.2, 0.8, 0.2, 1); }
  @keyframes rise { from { opacity: 0; transform: translateY(14px); } }
  h1 { margin: 12px 0 4px; font-size: 32px; line-height: 1.15; font-weight: 600; text-wrap: balance; }
  .lead { margin: 0 0 12px; font-size: 17px; }
  ul { margin: 0; padding: 0; list-style: none; display: grid; gap: 10px; color: var(--text-2); }
  ul li { position: relative; padding-left: 22px; }
  ul li::before { content: ""; position: absolute; left: 0; top: 0.45em; width: 8px; height: 8px; border-radius: 50%; background: var(--mint); }
  .stack { display: grid; gap: 14px; }
  :global(.warn) { background: linear-gradient(160deg, rgba(255,61,110,0.22), rgba(255,61,110,0.06)); }
  :global(.warn) p { margin: 0; font-size: 15px; }
  footer { display: grid; gap: 6px; }
  footer :global(.s-btn.primary) { min-height: 52px; }
</style>
