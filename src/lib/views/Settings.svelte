<script lang="ts">
  import { app } from "../state/app.svelte";
  import { APP_NAME } from "../brand";
  import { today } from "../core/dates";
  import { BackupError, APP_ID, backupNeedsPassphrase, makeBackup, readBackup, toCSV, type AppData } from "../core/backup";
  import type { Mode } from "../core/model";
  import { parseForeign } from "../import/index";
  import { readFileText, saveFile } from "../io/files";
  import { APP_VERSION } from "../settings/env";
  import Glass from "../ui/Glass.svelte";
  import Stepper from "../settings/Stepper.svelte";
  import InstallHint from "../settings/InstallHint.svelte";
  import "../settings/form.css";
  import PillSetup from "../pill/PillSetup.svelte";
  import PregnancySetup from "../modes/PregnancySetup.svelte";
  import { PasskeyUnsupported } from "../core/passkey";
  import ShareSection from "../share/ShareSection.svelte";
  import ReportSection from "../report/ReportSection.svelte";
  import NotifySection from "../notify/NotifySection.svelte";

  const MIN_PASS = 8;
  // Test switch for finding slow sections. ?cut=privacy,cycle,tracking,reminders,about hides those sections.
  const cut = new URLSearchParams(location.search).get("cut")?.split(",") ?? [];
  const slug = APP_NAME.toLowerCase().replace(/[^a-z0-9]+/g, "-");

  // Privacy
  let hasPass = $state(app.hasPassphrase);
  let newPass = $state("");
  let newPass2 = $state("");
  let passMsg = $state<{ ok: boolean; text: string } | null>(null);
  let hasKey = $state(app.hasPasskey);
  let keyBusy = $state(false);
  let keyMsg = $state<{ ok: boolean; text: string } | null>(null);
  const keyAvailable = app.passkeyAvailable;
  let persistMsg = $state("");
  let wipeOpen = $state(false);
  let wipeText = $state("");
  let wiping = $state(false);

  $effect(() => {
    navigator.storage?.persisted?.().then((p) => {
      persistMsg = p ? "Persistent storage is on. The browser keeps your data." : "";
    });
  });

  async function savePass() {
    passMsg = null;
    if (newPass.length < MIN_PASS) return void (passMsg = { ok: false, text: `Use at least ${MIN_PASS} characters.` });
    if (newPass !== newPass2) return void (passMsg = { ok: false, text: "The two passphrases differ." });
    try {
      await app.setPassphrase(newPass);
      hasKey = false;
      keyMsg = null;
      passMsg = { ok: true, text: hasPass ? "Passphrase changed." : "Passphrase set. The app asks for it after you lock it." };
      hasPass = true;
      newPass = newPass2 = "";
    } catch { passMsg = { ok: false, text: "The app could not save the passphrase." }; }
  }
  async function removePass() {
    passMsg = null;
    try {
      await app.setPassphrase(null);
      hasPass = false;
      hasKey = false;
      passMsg = { ok: true, text: "Passphrase removed. Anyone who opens this app can read your data." };
    } catch { passMsg = { ok: false, text: "The app could not remove the passphrase." }; }
  }
  async function toggleKey(on: boolean, box: HTMLInputElement) {
    keyMsg = null;
    keyBusy = true;
    try {
      if (on) await app.enablePasskey(); else await app.disablePasskey();
      hasKey = on;
      keyMsg = { ok: true, text: on ? "Passkey on." : "Passkey removed." };
    } catch (err) {
      hasKey = app.hasPasskey;
      box.checked = hasKey;
      keyMsg = { ok: false, text: err instanceof PasskeyUnsupported ? err.message : on ? "The app could not set up the passkey." : "The app could not remove the passkey." };
    }
    keyBusy = false;
  }
  async function persist() {
    if (!navigator.storage?.persist) return void (persistMsg = "This browser does not support persistent storage.");
    const ok = await navigator.storage.persist();
    persistMsg = ok
      ? "Persistent storage granted. The browser keeps your data."
      : "The browser declined. It may clear your data when space runs low. Save backups. Adding the app to the Home Screen can help.";
  }
  async function wipe() {
    wiping = true;
    await app.wipe();
  }

  // Backup
  let exportPass = $state("");
  let exportMsg = $state<{ ok: boolean; text: string } | null>(null);
  let exporting = $state(false);

  async function doExport(kind: "enc" | "json" | "csv") {
    exportMsg = null;
    if (kind === "enc" && exportPass.length < MIN_PASS) return void (exportMsg = { ok: false, text: `Use a backup passphrase with at least ${MIN_PASS} characters.` });
    exporting = true;
    try {
      const data = app.snapshot();
      const stamp = today();
      const [text, name, mime] =
        kind === "csv" ? [toCSV(data), `${slug}-${stamp}.csv`, "text/csv"]
        : kind === "json" ? [await makeBackup(data), `${slug}-backup-${stamp}.json`, "application/json"]
        : [await makeBackup(data, exportPass), `${slug}-backup-${stamp}.encrypted.json`, "application/json"];
      const res = await saveFile(name, text, mime);
      if (res === "cancelled") return;
      await app.markExported();
      exportMsg = { ok: true, text: res === "shared" ? "Backup shared." : "Backup saved to your downloads." };
      if (kind === "enc") exportPass = "";
    } catch { exportMsg = { ok: false, text: "The app could not create the file." }; }
    finally { exporting = false; }
  }

  // Import
  interface Pending { name: string; label: string; data: AppData; skipped: string[]; foreign: boolean }
  let fileText = $state<{ name: string; text: string } | null>(null);
  let importPass = $state("");
  let pending = $state<Pending | null>(null);
  let importMode = $state<"merge" | "replace">("merge");
  let importMsg = $state<{ ok: boolean; text: string } | null>(null);
  let fileInput = $state<HTMLInputElement>();

  const needsPass = $derived(!!fileText && !pending && backupNeedsPassphrase(fileText.text));

  async function pick(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0];
    input.value = "";
    pending = null; importMsg = null; importPass = "";
    if (!f) return;
    fileText = { name: f.name, text: await readFileText(f) };
    if (!backupNeedsPassphrase(fileText.text)) await open();
  }

  function isOwnBackup(text: string): boolean {
    try { return JSON.parse(text)?.app === APP_ID; } catch { return false; }
  }

  async function open() {
    if (!fileText) return;
    importMsg = null;
    const { name, text } = fileText;
    try {
      if (isOwnBackup(text)) {
        const data = await readBackup(text, importPass || undefined);
        pending = { name, label: "Backup from this app", data, skipped: [], foreign: false };
        importMode = "merge";
      } else {
        const f = await parseForeign(name, text);
        if (!f) return void (importMsg = { ok: false, text: "The app does not recognize this file." });
        pending = { name, label: f.source, data: { days: f.data.days, customTags: f.data.customTags, settings: app.snapshot().settings }, skipped: f.skipped, foreign: true };
        importMode = "merge";
      }
    } catch (err) {
      importMsg = { ok: false, text: err instanceof BackupError ? err.message : "The app could not read this file." };
    }
  }

  async function confirmImport() {
    if (!pending) return;
    try {
      await app.importData(pending.data, pending.foreign ? "merge" : importMode);
      importMsg = { ok: true, text: `Imported ${pending.data.days.length} days.` };
      pending = null; fileText = null; importPass = "";
    } catch { importMsg = { ok: false, text: "The import failed. Your data is unchanged." }; }
  }
  function cancelImport() { pending = null; fileText = null; importPass = ""; importMsg = null; }

  // Cycle
  const modes: { id: Mode; label: string }[] = [
    { id: "track", label: "Track" },
    { id: "conceive", label: "Conceive" },
    { id: "pregnancy", label: "Pregnancy" },
    { id: "perimenopause", label: "Perimenopause" },
  ];
  const s = $derived(app.settings);
  const ringStyles = [{ id: "pills", label: "Glass pills" }, { id: "dots", label: "Phase arcs" }] as const;
  const ringStyle = $derived(app.extra<string>("ringStyle") ?? "pills");
  const hasDays = $derived(Object.keys(app.days).length > 0);
</script>

<header><h1 class="display">You</h1></header>

<div class="groups">
  <InstallHint />

  {#if !cut.includes("privacy")}
  <section style:--accent="var(--iris)">
    <h2>Privacy and backup</h2>
    <Glass pad="0">
      <div class="s-group">
        <details class="s-fold">
          <summary><span class="t">Passphrase</span><span class="st">{hasPass ? "On" : "Not set"}</span></summary>
          <div class="s-body">
            <p class="s-hint">{hasPass ? "A passphrase protects your data." : "No passphrase is set. Anyone who opens this app can read your data."}</p>
            {#if hasPass && keyAvailable}
              <label class="switch">
                <span class="txt"><span class="l">Unlock with Face ID or fingerprint</span><span class="h">Uses a passkey on this device. The passphrase stays as a fallback.</span></span>
                <input type="checkbox" role="switch" checked={hasKey} disabled={keyBusy} onchange={(e) => toggleKey(e.currentTarget.checked, e.currentTarget)} />
              </label>
              {#if keyMsg}<p class={keyMsg.ok ? "s-ok" : "s-err"} role="status">{keyMsg.text}</p>{/if}
            {/if}
            <form class="stack" onsubmit={(e) => { e.preventDefault(); savePass(); }}>
              <label class="s-field"><span class="s-label">{hasPass ? "New passphrase" : "Passphrase"}</span>
                <input class="s-input" type="password" autocomplete="new-password" bind:value={newPass} /></label>
              <label class="s-field"><span class="s-label">Repeat passphrase</span>
                <input class="s-input" type="password" autocomplete="new-password" bind:value={newPass2} /></label>
              <p class="s-hint">Nobody can recover a lost passphrase.</p>
              <div class="btns">
                <button class="s-btn primary" type="submit" disabled={!newPass}>{hasPass ? "Change passphrase" : "Set passphrase"}</button>
                {#if hasPass}<button class="s-btn" type="button" onclick={removePass}>Remove passphrase</button>{/if}
              </div>
              {#if passMsg}<p class={passMsg.ok ? "s-ok" : "s-err"} role="status">{passMsg.text}</p>{/if}
            </form>
          </div>
        </details>
        <details class="s-fold">
          <summary><span class="t">Lock and storage</span><span class="st">{hasPass ? "Lock available" : "No lock"}</span></summary>
          <div class="s-body">
            <button class="s-btn block" disabled={!hasPass} onclick={() => app.lock()}>Lock now</button>
            {#if !hasPass}<p class="s-hint">Set a passphrase to use the lock.</p>{/if}
            <p class="s-hint">Browsers can clear stored data when space runs low. Ask the browser to keep it.</p>
            <button class="s-btn block" onclick={persist}>Request persistent storage</button>
            {#if persistMsg}<p class="s-hint" role="status">{persistMsg}</p>{/if}
          </div>
        </details>
        <details class="s-fold" id="backup">
          <summary><span class="t">Backup</span><span class="st">{s.lastExportAt ? "Last " + new Date(s.lastExportAt).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) : hasDays ? "Not saved yet" : "No data yet"}</span></summary>
          <div class="s-body">
            <p class="s-hint">
              {#if s.lastExportAt}Last backup on {new Date(s.lastExportAt).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" })}.
              {:else if hasDays}You have not saved a backup yet.
              {:else}Your backup files will appear here.{/if}
            </p>
            <label class="s-field"><span class="s-label">Backup passphrase</span>
              <input class="s-input" type="password" autocomplete="new-password" bind:value={exportPass} /></label>
            <button class="s-btn primary block" disabled={exporting} onclick={() => doExport("enc")}>Export encrypted backup</button>
            <p class="s-hint">You need this passphrase to restore the backup. Nobody can recover it.</p>
            <div class="btns">
              <button class="s-btn" disabled={exporting} onclick={() => doExport("json")}>Export plain JSON</button>
              <button class="s-btn" disabled={exporting} onclick={() => doExport("csv")}>Export CSV</button>
            </div>
            <p class="s-hint">Plain JSON and CSV files are not encrypted. Keep them private.</p>
            {#if exportMsg}<p class={exportMsg.ok ? "s-ok" : "s-err"} role="status">{exportMsg.text}</p>{/if}
          </div>
        </details>
        <details class="s-fold" open={!!(fileText || pending || importMsg) || undefined}>
          <summary><span class="t">Restore or import</span><span class="st">From a file</span></summary>
          <div class="s-body">
            <input bind:this={fileInput} type="file" accept=".json,.csv,.txt,.zip,application/json,text/csv,text/plain" hidden onchange={pick} />
            {#if !fileText && !pending}
              <p class="s-hint">Restore a backup from this app or import a file from another app.</p>
              <button class="s-btn block" onclick={() => fileInput?.click()}>Choose file to import</button>
            {/if}
            {#if needsPass}
              <p class="s-hint">{fileText?.name} is encrypted. Enter its passphrase.</p>
              <form class="stack" onsubmit={(e) => { e.preventDefault(); open(); }}>
                <label class="s-field"><span class="s-label">Backup passphrase</span>
                  <input class="s-input" type="password" autocomplete="off" bind:value={importPass} /></label>
                <div class="btns">
                  <button class="s-btn primary" type="submit" disabled={!importPass}>Open backup</button>
                  <button class="s-btn quiet" type="button" onclick={cancelImport}>Cancel</button>
                </div>
              </form>
            {/if}
            {#if pending}
              <p><strong>{pending.label}</strong>. {pending.data.days.length} {pending.data.days.length === 1 ? "day" : "days"} found in {pending.name}.</p>
              {#if pending.skipped.length}<p class="s-hint">Skipped fields. {pending.skipped.join(", ")}.</p>{/if}
              {#if pending.foreign}
                <p class="s-hint">The app merges these days with your data. Newer entries win.</p>
              {:else}
                <fieldset>
                  <legend class="s-label">How to import</legend>
                  <label class="opt"><input type="radio" bind:group={importMode} value="merge" /><span>Merge with my data. Newer entries win.</span></label>
                  <label class="opt"><input type="radio" bind:group={importMode} value="replace" /><span>Replace my data with the backup.</span></label>
                </fieldset>
              {/if}
              <div class="btns">
                <button class="s-btn primary" onclick={confirmImport}>{!pending.foreign && importMode === "replace" ? "Replace data" : "Merge data"}</button>
                <button class="s-btn quiet" onclick={cancelImport}>Cancel</button>
              </div>
            {/if}
            {#if importMsg}<p class={importMsg.ok ? "s-ok" : "s-err"} role="status">{importMsg.text}</p>{/if}
          </div>
        </details>
      </div>
    </Glass>
  </section>
  {/if}

  {#if !cut.includes("cycle")}
  <section style:--accent="var(--bloom)">
    <h2>Cycle</h2>
    <Glass>
      <fieldset class="modes">
        <legend class="s-label">Mode</legend>
        <div class="seg">
          {#each modes as m}
            <label class:on={s.mode === m.id}><input type="radio" name="mode" value={m.id} checked={s.mode === m.id} onchange={() => app.updateSettings({ mode: m.id })} /><span>{m.label}</span></label>
          {/each}
        </div>
      </fieldset>
      <fieldset class="modes ring">
        <legend class="s-label">Home ring</legend>
        <div class="seg">
          {#each ringStyles as m}
            <label class:on={ringStyle === m.id}><input type="radio" name="ring" value={m.id} checked={ringStyle === m.id} onchange={() => app.setExtra("ringStyle", m.id)} /><span>{m.label}</span></label>
          {/each}
        </div>
      </fieldset>
      <div class="rows">
        <Stepper label="Cycle length" hint="Used until you have two full cycles" value={s.defaultCycleLength} min={20} max={45} unit="days" onchange={(v) => app.updateSettings({ defaultCycleLength: v })} />
        <Stepper label="Period length" value={s.defaultPeriodLength} min={2} max={10} unit="days" onchange={(v) => app.updateSettings({ defaultPeriodLength: v })} />
        <label class="switch">
          <span class="txt"><span class="l">Show fertility</span><span class="h">Fertile window and ovulation on Today and Calendar</span></span>
          <input type="checkbox" role="switch" checked={s.showFertility} onchange={(e) => app.updateSettings({ showFertility: e.currentTarget.checked })} />
        </label>
        <Stepper label="Period reminder" hint="Days before the predicted start" value={s.reminderLeadDays} min={0} max={7} unit={s.reminderLeadDays === 1 ? "day" : "days"} onchange={(v) => app.updateSettings({ reminderLeadDays: v })} />
        <Stepper label="Backup reminder" hint="Days after the last backup" value={s.backupNudgeDays} min={7} max={180} step={7} unit="days" onchange={(v) => app.updateSettings({ backupNudgeDays: v })} />
      </div>
    </Glass>
  </section>
  {/if}

  {#if !cut.includes("tracking")}
  <section style:--accent="var(--bloom-soft)">
    <h2>Tracking</h2>
    <div class="extras">
      <PillSetup />
      {#if app.settings.mode === "pregnancy"}<PregnancySetup />{/if}
    </div>
  </section>
  {/if}

  {#if !cut.includes("reminders")}
  <section style:--accent="var(--pearl)">
    <h2>Reminders and sharing</h2>
    <div class="extras">
      <NotifySection />
      <ShareSection />
      <ReportSection />
    </div>
  </section>
  {/if}

  {#if !cut.includes("danger")}
  <section class="dz">
    <Glass class="danger" pad="16px">
      <div class="stack">
        {#if !wipeOpen}
          <button class="s-btn danger block" onclick={() => (wipeOpen = true)}>Delete all data</button>
        {:else}
          <p class="s-hint">This removes every entry and setting from this device. You cannot undo it. Type DELETE to confirm.</p>
          <input class="s-input" aria-label="Type DELETE to confirm" autocapitalize="characters" autocomplete="off" bind:value={wipeText} placeholder="DELETE" />
          <div class="btns">
            <button class="s-btn danger" disabled={wipeText !== "DELETE" || wiping} onclick={wipe}>Delete everything</button>
            <button class="s-btn quiet" onclick={() => { wipeOpen = false; wipeText = ""; }}>Cancel</button>
          </div>
        {/if}
      </div>
    </Glass>
  </section>
  {/if}

  {#if !cut.includes("about")}
  <section style:--accent="var(--apricot)">
    <h2>About</h2>
    <Glass>
      <div class="stack">
        <p class="name"><span class="display">{APP_NAME}</span> <span class="s-hint">Version {APP_VERSION}, build {typeof __BUILD__ === "string" ? __BUILD__ : "dev"}</span></p>
        <p class="s-hint">This app makes no network requests. Your data stays on this device.</p>
        <p class="s-hint">Predictions are estimates. They are not birth control.</p>
      </div>
    </Glass>
  </section>
  {/if}
</div>

<style>
  header { margin: -2px 2px 18px; }
  h1 { margin: 0; font-size: 30px; font-weight: 600; line-height: 1.15; }
  .groups { display: grid; gap: 30px; }
  section { display: grid; gap: 12px; }
  h2 { margin: 0 4px; font-size: 15px; font-weight: 650; color: var(--text-2); display: flex; align-items: center; gap: 10px; }
  h2::before { content: ""; width: 10px; height: 10px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 14px var(--accent); }
  .stack { display: grid; gap: 14px; }
  .btns { display: flex; flex-wrap: wrap; gap: 10px; }
  p { margin: 0; }
  .name { display: flex; align-items: baseline; gap: 12px; }
  .name .display { font-size: 26px; }
  fieldset { border: 0; margin: 0; padding: 0; display: grid; gap: 10px; min-width: 0; }
  legend { padding: 0; margin-bottom: 8px; }
  .opt { display: flex; gap: 12px; align-items: flex-start; min-height: 44px; align-items: center; }
  .opt input { width: 22px; height: 22px; accent-color: var(--mint); flex: none; }
  .seg { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .seg label { position: relative; display: grid; place-items: center; min-height: 46px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.16); cursor: pointer; font-weight: 600; font-size: 15px; transition: background 0.2s; }
  .seg label.on { background: var(--bloom); color: var(--ink); border-color: transparent; }
  .seg input { position: absolute; opacity: 0; inset: 0; cursor: pointer; }
  .seg label:has(:focus-visible) { outline: 2px solid var(--pearl); outline-offset: 3px; }
  .rows { display: grid; gap: 6px; margin-top: 14px; }
  .switch { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 52px; cursor: pointer; }
  .switch .txt { display: grid; gap: 2px; }
  .switch .l { font-weight: 600; }
  .switch .h { font-size: 13px; color: var(--text-2); }
  .switch input { appearance: none; -webkit-appearance: none; flex: none; width: 52px; height: 32px; border-radius: 999px; background: rgba(255,255,255,0.18); position: relative; cursor: pointer; transition: background 0.2s; }
  .switch input::after { content: ""; position: absolute; top: 3px; left: 3px; width: 26px; height: 26px; border-radius: 50%; background: #fff; transition: transform 0.2s; }
  .switch input:checked { background: var(--iris); }
  .switch input:checked::after { transform: translateX(20px); }
  :global(.danger) { background: linear-gradient(160deg, rgba(255,61,110,0.14), rgba(255,61,110,0.03)); }
  section.dz { margin-top: 2px; }
  .extras { display: grid; gap: 14px; }
</style>
