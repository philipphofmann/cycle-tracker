<script lang="ts">
  import { app } from "../state/app.svelte";
  import { APP_NAME } from "../brand";
  import { t, i18n, type LangSetting } from "../i18n/index.svelte";
  import { today } from "../core/dates";
  import { BackupError, APP_ID, backupNeedsPassphrase, makeBackup, readBackup, toCSV, type AppData } from "../core/backup";
  import type { Mode } from "../core/model";
  import { parseForeign, ImportTooLargeError } from "../import/index";
  import { readFileText, saveFile } from "../io/files";
  import { isZipFile, readClueZip, zipNeedsPassword, zipErrorText } from "../import/zip";
  import { APP_VERSION, TEST_HOST } from "../settings/env";
  import { demoEntries } from "../demo";
  import Glass from "../ui/Glass.svelte";
  import Stepper from "../settings/Stepper.svelte";
  import InstallHint from "../settings/InstallHint.svelte";
  import "../settings/form.css";
  import PillSetup from "../pill/PillSetup.svelte";
  import ContraceptionSetup from "../contraception/ContraceptionSetup.svelte";
  import PregnancySetup from "../modes/PregnancySetup.svelte";
  import { PasskeyUnsupported } from "../core/passkey";
  import ImportGuide from "../import/ImportGuide.svelte";
  import ShareSection from "../share/ShareSection.svelte";
  import ReportSection from "../report/ReportSection.svelte";
  import NotifySection from "../notify/NotifySection.svelte";
  import TrackingSection from "../settings/TrackingSection.svelte";
  import BackgroundPicker from "../settings/BackgroundPicker.svelte";
  import { THEMES, parseTheme } from "../ui/theme";

  const MIN_PASS = 8;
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
  let testMsg = $state("");
  let wipeText = $state("");
  let wiping = $state(false);

  $effect(() => {
    navigator.storage?.persisted?.().then((p) => {
      persistMsg = p ? t("Persistent storage is on. The browser keeps your data.") : "";
    });
  });

  async function savePass() {
    passMsg = null;
    if (newPass.length < MIN_PASS) return void (passMsg = { ok: false, text: t("Use at least {n} characters.", { n: MIN_PASS }) });
    if (newPass !== newPass2) return void (passMsg = { ok: false, text: t("The two passphrases differ.") });
    try {
      await app.setPassphrase(newPass);
      hasKey = false;
      keyMsg = null;
      passMsg = { ok: true, text: hasPass ? t("Passphrase changed.") : t("Passphrase set. The app asks for it after you lock it.") };
      hasPass = true;
      newPass = newPass2 = "";
    } catch { passMsg = { ok: false, text: t("The app could not save the passphrase.") }; }
  }
  async function removePass() {
    passMsg = null;
    try {
      await app.setPassphrase(null);
      hasPass = false;
      hasKey = false;
      passMsg = { ok: true, text: t("Passphrase removed. Anyone who opens this app can read your data.") };
    } catch { passMsg = { ok: false, text: t("The app could not remove the passphrase.") }; }
  }
  async function toggleKey(on: boolean, box: HTMLInputElement) {
    keyMsg = null;
    keyBusy = true;
    try {
      if (on) await app.enablePasskey(); else await app.disablePasskey();
      hasKey = on;
      keyMsg = { ok: true, text: on ? t("Passkey on.") : t("Passkey removed.") };
    } catch (err) {
      hasKey = app.hasPasskey;
      box.checked = hasKey;
      keyMsg = { ok: false, text: err instanceof PasskeyUnsupported ? t(err.message) : on ? t("The app could not set up the passkey.") : t("The app could not remove the passkey.") };
    }
    keyBusy = false;
  }
  async function persist() {
    if (!navigator.storage?.persist) return void (persistMsg = t("This browser does not support persistent storage."));
    const ok = await navigator.storage.persist();
    persistMsg = ok
      ? t("Persistent storage granted. The browser keeps your data.")
      : t("The browser declined. It may clear your data when space runs low. Save backups. Adding the app to the Home Screen can help.");
  }
  const wipeWord = $derived(t("DELETE"));
  const fmtTs = (ts: number, month: "short" | "long") => new Date(ts).toLocaleDateString(i18n.locale, { day: "numeric", month, year: "numeric" });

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
    if (kind === "enc" && exportPass.length < MIN_PASS) return void (exportMsg = { ok: false, text: t("Use a backup passphrase with at least {n} characters.", { n: MIN_PASS }) });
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
      exportMsg = { ok: true, text: res === "shared" ? t("Backup shared.") : t("Backup saved to your downloads.") };
      if (kind === "enc") exportPass = "";
    } catch { exportMsg = { ok: false, text: t("The app could not create the file.") }; }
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
  /** A ZIP that waits for its password. */
  let zipFile = $state<File | null>(null);
  let zipPass = $state("");
  let zipBusy = $state(false);

  const needsPass = $derived(!!fileText && !pending && backupNeedsPassphrase(fileText.text));

  async function pick(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0];
    input.value = "";
    pending = null; importMsg = null; importPass = ""; zipFile = null; zipPass = ""; fileText = null;
    if (!f) return;
    if (await isZipFile(f)) {
      try {
        if (await zipNeedsPassword(f)) { zipFile = f; return; }
        fileText = { name: f.name, text: await readClueZip(f) };
        await open();
      } catch (err) { fileText = null; importMsg = { ok: false, text: err instanceof ImportTooLargeError ? t(err.message) : zipErrorText(err) }; }
      return;
    }
    fileText = { name: f.name, text: await readFileText(f) };
    if (!backupNeedsPassphrase(fileText.text)) await open();
  }

  async function openZip() {
    if (!zipFile || zipBusy) return;
    zipBusy = true; importMsg = null;
    try {
      fileText = { name: zipFile.name, text: await readClueZip(zipFile, zipPass) };
      zipFile = null; zipPass = "";
      await open();
    } catch (err) {
      importMsg = { ok: false, text: err instanceof ImportTooLargeError ? t(err.message) : zipErrorText(err) };
      if (!(err as { reason?: string }).reason || (err as { reason?: string }).reason !== "password") zipFile = null;
    } finally { zipBusy = false; }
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
        pending = { name, label: t("Backup from this app"), data, skipped: [], foreign: false };
        importMode = "merge";
      } else {
        const f = await parseForeign(name, text);
        if (!f) return void (importMsg = { ok: false, text: t("The app does not recognize this file.") });
        pending = { name, label: f.source, data: { days: f.data.days, customTags: f.data.customTags, settings: app.snapshot().settings }, skipped: f.skipped, foreign: true };
        importMode = "merge";
      }
    } catch (err) {
      importMsg = { ok: false, text: err instanceof BackupError || err instanceof ImportTooLargeError ? t(err.message) : t("The app could not read this file.") };
    }
  }

  async function confirmImport() {
    if (!pending) return;
    try {
      await app.importData(pending.data, pending.foreign ? "merge" : importMode);
      importMsg = { ok: true, text: pending.data.days.length === 1 ? t("Imported 1 day.") : t("Imported {n} days.", { n: pending.data.days.length }) };
      pending = null; fileText = null; importPass = "";
    } catch { importMsg = { ok: false, text: t("The import failed. Your data is unchanged.") }; }
  }
  function cancelImport() { zipFile = null; zipPass = ""; pending = null; fileText = null; importPass = ""; importMsg = null; }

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
  const themeChoice = $derived(parseTheme(app.extra("theme")));
  const langs: { id: LangSetting; label: string }[] = [{ id: "auto", label: "Automatic" }, { id: "en", label: "English" }, { id: "de", label: "Deutsch" }];
  const hasDays = $derived(Object.keys(app.days).length > 0);
</script>

<header><h1 class="display">{t("You")}</h1></header>

<div class="groups">
  <InstallHint />

  <section style:--accent="var(--iris)">
    <h2>{t("Privacy and backup")}</h2>
    <Glass pad="0">
      <div class="s-group">
        <details class="s-fold">
          <summary><span class="t">{t("Passphrase")}</span><span class="st">{hasPass ? t("On") : t("Not set")}</span></summary>
          <div class="s-body">
            <p class="s-hint">{hasPass ? t("A passphrase protects your data.") : t("No passphrase is set. Anyone who opens this app can read your data.")}</p>
            {#if hasPass && keyAvailable}
              <label class="switch">
                <span class="txt"><span class="l">{t("Unlock with Face ID or fingerprint")}</span><span class="h">{t("Uses a passkey on this device. The passphrase stays as a fallback.")}</span></span>
                <input type="checkbox" role="switch" checked={hasKey} disabled={keyBusy} onchange={(e) => toggleKey(e.currentTarget.checked, e.currentTarget)} />
              </label>
              {#if keyMsg}<p class={keyMsg.ok ? "s-ok" : "s-err"} role="status">{keyMsg.text}</p>{/if}
            {/if}
            <form class="stack" onsubmit={(e) => { e.preventDefault(); savePass(); }}>
              <label class="s-field"><span class="s-label">{hasPass ? t("New passphrase") : t("Passphrase")}</span>
                <input class="s-input" type="password" autocomplete="new-password" bind:value={newPass} /></label>
              <label class="s-field"><span class="s-label">{t("Repeat passphrase")}</span>
                <input class="s-input" type="password" autocomplete="new-password" bind:value={newPass2} /></label>
              <p class="s-hint">{t("Nobody can recover a lost passphrase.")}</p>
              <div class="btns">
                <button class="s-btn primary" type="submit" disabled={!newPass}>{hasPass ? t("Change passphrase") : t("Set passphrase")}</button>
                {#if hasPass}<button class="s-btn" type="button" onclick={removePass}>{t("Remove passphrase")}</button>{/if}
              </div>
              {#if passMsg}<p class={passMsg.ok ? "s-ok" : "s-err"} role="status">{passMsg.text}</p>{/if}
            </form>
          </div>
        </details>
        <details class="s-fold">
          <summary><span class="t">{t("Lock and storage")}</span><span class="st">{hasPass ? t("Lock available") : t("No lock")}</span></summary>
          <div class="s-body">
            <button class="s-btn block" disabled={!hasPass} onclick={() => app.lock()}>{t("Lock now")}</button>
            {#if !hasPass}<p class="s-hint">{t("Set a passphrase to use the lock.")}</p>{/if}
            <p class="s-hint">{t("Browsers can clear stored data when space runs low. Ask the browser to keep it.")}</p>
            <button class="s-btn block" onclick={persist}>{t("Request persistent storage")}</button>
            {#if persistMsg}<p class="s-hint" role="status">{persistMsg}</p>{/if}
          </div>
        </details>
        <details class="s-fold" id="backup">
          <summary><span class="t">{t("Backup")}</span><span class="st">{s.lastExportAt ? t("Last {date}", { date: fmtTs(s.lastExportAt, "short") }) : hasDays ? t("Not saved yet") : t("No data yet")}</span></summary>
          <div class="s-body">
            <p class="s-hint">
              {#if s.lastExportAt}{t("Last backup on {date}.", { date: fmtTs(s.lastExportAt, "long") })}
              {:else if hasDays}{t("You have not saved a backup yet.")}
              {:else}{t("Your backup files will appear here.")}{/if}
            </p>
            <label class="s-field"><span class="s-label">{t("Backup passphrase")}</span>
              <input class="s-input" type="password" autocomplete="new-password" bind:value={exportPass} /></label>
            <button class="s-btn primary block" disabled={exporting} onclick={() => doExport("enc")}>{t("Export encrypted backup")}</button>
            <p class="s-hint">{t("You need this passphrase to restore the backup. Nobody can recover it.")}</p>
            <div class="btns">
              <button class="s-btn" disabled={exporting} onclick={() => doExport("json")}>{t("Export plain JSON")}</button>
              <button class="s-btn" disabled={exporting} onclick={() => doExport("csv")}>{t("Export CSV")}</button>
            </div>
            <p class="s-hint">{t("Plain JSON and CSV files are not encrypted. Keep them private.")}</p>
            {#if exportMsg}<p class={exportMsg.ok ? "s-ok" : "s-err"} role="status">{exportMsg.text}</p>{/if}
          </div>
        </details>
        <details class="s-fold" open={!!(fileText || pending || importMsg || zipFile) || undefined}>
          <summary><span class="t">{t("Restore or import")}</span><span class="st">{t("From a file")}</span></summary>
          <div class="s-body">
            <input bind:this={fileInput} type="file" accept=".json,.csv,.txt,.zip,application/json,text/csv,text/plain" hidden onchange={pick} />
            {#if !fileText && !pending && !zipFile}
              <p class="s-hint">{t("Restore a backup from this app or import a file from another app.")}</p>
              <button class="s-btn block" onclick={() => fileInput?.click()}>{t("Choose file to import")}</button>
              <ImportGuide onimport={async (f) => { await app.importData({ days: f.data.days, customTags: f.data.customTags, settings: app.snapshot().settings }, "merge"); }} />
            {/if}
            {#if zipFile}
              <p class="s-hint">{t("Password for {file}", { file: zipFile.name })}</p>
              <form class="stack" onsubmit={(e) => { e.preventDefault(); openZip(); }}>
                <label class="s-field"><span class="s-label">{t("ZIP password")}</span>
                  <input class="s-input" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" bind:value={zipPass} /></label>
                {#if importMsg}<p class={importMsg.ok ? "s-ok" : "s-err"} role="status">{importMsg.text}</p>{/if}
                <p class="s-hint">{t("Clue shows this password in the app when you request the export. It is not in the email.")}</p>
                <div class="btns">
                  <button class="s-btn primary" type="submit" disabled={zipBusy || !zipPass}>{zipBusy ? t("Preparing") : t("Open ZIP and import")}</button>
                  <button class="s-btn quiet" type="button" onclick={cancelImport}>{t("Cancel")}</button>
                </div>
              </form>
            {/if}
            {#if needsPass}
              <p class="s-hint">{t("{name} is encrypted. Enter its passphrase.", { name: fileText?.name ?? "" })}</p>
              <form class="stack" onsubmit={(e) => { e.preventDefault(); open(); }}>
                <label class="s-field"><span class="s-label">{t("Backup passphrase")}</span>
                  <input class="s-input" type="password" autocomplete="off" bind:value={importPass} /></label>
                <div class="btns">
                  <button class="s-btn primary" type="submit" disabled={!importPass}>{t("Open backup")}</button>
                  <button class="s-btn quiet" type="button" onclick={cancelImport}>{t("Cancel")}</button>
                </div>
              </form>
            {/if}
            {#if pending}
              <p><strong>{pending.label}</strong>. {pending.data.days.length === 1 ? t("1 day found in {name}.", { name: pending.name }) : t("{n} days found in {name}.", { n: pending.data.days.length, name: pending.name })}</p>
              {#if pending.skipped.length}<p class="s-hint">{t("Skipped fields. {list}.", { list: pending.skipped.join(", ") })}</p>{/if}
              {#if pending.foreign}
                <p class="s-hint">{t("The app merges these days with your data. Newer entries win.")}</p>
              {:else}
                <fieldset>
                  <legend class="s-label">{t("How to import")}</legend>
                  <label class="opt"><input type="radio" bind:group={importMode} value="merge" /><span>{t("Merge with my data. Newer entries win.")}</span></label>
                  <label class="opt"><input type="radio" bind:group={importMode} value="replace" /><span>{t("Replace my data with the backup.")}</span></label>
                </fieldset>
              {/if}
              <div class="btns">
                <button class="s-btn primary" onclick={confirmImport}>{!pending.foreign && importMode === "replace" ? t("Replace data") : t("Merge data")}</button>
                <button class="s-btn quiet" onclick={cancelImport}>{t("Cancel")}</button>
              </div>
            {/if}
            {#if importMsg && !zipFile}<p class={importMsg.ok ? "s-ok" : "s-err"} role="status">{importMsg.text}</p>{/if}
          </div>
        </details>
      </div>
    </Glass>
  </section>

  <section style:--accent="var(--bloom)">
    <h2>{t("Cycle")}</h2>
    <Glass>
      <fieldset class="modes">
        <legend class="s-label">{t("Mode")}</legend>
        <div class="seg">
          {#each modes as m}
            <label class:on={s.mode === m.id}><input type="radio" name="mode" value={m.id} checked={s.mode === m.id} onchange={() => app.updateSettings({ mode: m.id })} /><span>{t(m.label)}</span></label>
          {/each}
        </div>
      </fieldset>
      <fieldset class="modes ring">
        <legend class="s-label">{t("Home ring")}</legend>
        <div class="seg">
          {#each ringStyles as m}
            <label class:on={ringStyle === m.id}><input type="radio" name="ring" value={m.id} checked={ringStyle === m.id} onchange={() => app.setExtra("ringStyle", m.id)} /><span>{t(m.label)}</span></label>
          {/each}
        </div>
      </fieldset>
      <fieldset class="modes ring">
        <legend class="s-label">{t("Appearance")}</legend>
        <div class="seg three">
          {#each THEMES as m}
            <label class:on={themeChoice === m.id}><input type="radio" name="theme" value={m.id} checked={themeChoice === m.id} onchange={() => app.setExtra("theme", m.id)} /><span>{t(m.label)}</span></label>
          {/each}
        </div>
      </fieldset>
      <fieldset class="modes ring">
        <legend class="s-label">{t("Background")}</legend>
        <BackgroundPicker />
      </fieldset>
      <fieldset class="modes ring">
        <legend class="s-label">{t("Language")}</legend>
        <div class="seg three">
          {#each langs as m}
            <label class:on={i18n.setting === m.id}><input type="radio" name="lang" value={m.id} checked={i18n.setting === m.id} onchange={() => i18n.set(m.id)} /><span>{m.id === "auto" ? t(m.label) : m.label}</span></label>
          {/each}
        </div>
      </fieldset>
      <div class="rows">
        <Stepper label={t("Cycle length")} hint={t("Used until you have two full cycles")} value={s.defaultCycleLength} min={20} max={45} unit={t("days")} onchange={(v) => app.updateSettings({ defaultCycleLength: v })} />
        <Stepper label={t("Period length")} value={s.defaultPeriodLength} min={2} max={10} unit={t("days")} onchange={(v) => app.updateSettings({ defaultPeriodLength: v })} />
        <label class="switch">
          <span class="txt"><span class="l">{t("Show fertility")}</span><span class="h">{t("Fertile window and ovulation on Today and Calendar")}</span></span>
          <input type="checkbox" role="switch" checked={s.showFertility} onchange={(e) => app.updateSettings({ showFertility: e.currentTarget.checked })} />
        </label>
        <Stepper label={t("Period reminder")} hint={t("Days before the predicted start")} value={s.reminderLeadDays} min={0} max={7} unit={s.reminderLeadDays === 1 ? t("day") : t("days")} onchange={(v) => app.updateSettings({ reminderLeadDays: v })} />
        <Stepper label={t("Backup reminder")} hint={t("Days after the last backup")} value={s.backupNudgeDays} min={7} max={180} step={7} unit={t("days")} onchange={(v) => app.updateSettings({ backupNudgeDays: v })} />
      </div>
    </Glass>
  </section>

  <section style:--accent="var(--bloom-soft)">
    <h2>{t("Tracking")}</h2>
    <div class="extras">
      <TrackingSection />
      <PillSetup />
      <ContraceptionSetup />
      {#if app.settings.mode === "pregnancy"}<PregnancySetup />{/if}
    </div>
  </section>

  <section style:--accent="var(--pearl)">
    <h2>{t("Reminders and sharing")}</h2>
    <div class="extras">
      <NotifySection />
      <ShareSection />
      <ReportSection />
    </div>
  </section>

  <section class="dz">
    <Glass class="danger" pad="16px">
      <div class="stack">
        {#if !wipeOpen}
          <button class="s-btn danger block" onclick={() => (wipeOpen = true)}>{t("Delete all data")}</button>
        {:else}
          <p class="s-hint">{t("This removes every entry and setting from this device. You cannot undo it. Type {word} to confirm.", { word: wipeWord })}</p>
          <input class="s-input" aria-label={t("Type {word} to confirm", { word: wipeWord })} autocapitalize="characters" autocomplete="off" bind:value={wipeText} placeholder={wipeWord} />
          <div class="btns">
            <button class="s-btn danger" disabled={wipeText !== wipeWord || wiping} onclick={wipe}>{t("Delete everything")}</button>
            <button class="s-btn quiet" onclick={() => { wipeOpen = false; wipeText = ""; }}>{t("Cancel")}</button>
          </div>
        {/if}
      </div>
    </Glass>
  </section>

  <section style:--accent="var(--apricot)">
    <h2>{t("About")}</h2>
    <Glass>
      <div class="stack">
        <p class="name"><span class="display">{APP_NAME}</span> <span class="s-hint">{t("Version {version}, build {build}", { version: APP_VERSION, build: typeof __BUILD__ === "string" ? __BUILD__ : "dev" })}</span></p>
        <p class="s-hint">{t("This app makes no network requests. Your data stays on this device.")}</p>
        <p class="s-hint">{t("Predictions are estimates. They are not birth control.")}</p>
        {#if TEST_HOST}
          <button class="s-btn block" onclick={async () => { await app.addTestData(demoEntries()); testMsg = t("Test data added. Days you logged yourself stay."); }}>{t("Add test data")}</button>
          {#if testMsg}<p class="s-ok" role="status">{testMsg}</p>{/if}
        {/if}
      </div>
    </Glass>
  </section>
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
  .name { display: flex; flex-wrap: wrap; align-items: baseline; gap: 2px 12px; }
  .name .display { font-size: 26px; }
  fieldset { border: 0; margin: 0; padding: 0; display: grid; gap: 10px; min-width: 0; }
  legend { padding: 0; margin-bottom: 8px; }
  .opt { display: flex; gap: 12px; align-items: flex-start; min-height: 44px; align-items: center; }
  .opt input { width: 22px; height: 22px; accent-color: var(--mint); flex: none; }
  .seg { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
  .seg.three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .seg.three label { font-size: 14px; padding: 0 4px; text-align: center; }
  .seg label { position: relative; display: grid; place-items: center; min-height: 46px; border-radius: 999px; border: 1px solid rgba(var(--wh), 0.16); cursor: pointer; font-weight: 600; font-size: 15px; transition: background 0.2s; }
  .seg label.on { background: var(--bloom); color: var(--on-fill); border-color: transparent; }
  .seg input { position: absolute; opacity: 0; inset: 0; cursor: pointer; }
  .seg label:has(:focus-visible) { outline: 2px solid var(--focus); outline-offset: 3px; }
  .modes { margin-bottom: 18px; }
  .rows { display: grid; gap: 12px; }
  .switch { display: flex; align-items: center; justify-content: space-between; gap: 12px; min-height: 52px; cursor: pointer; }
  .switch .txt { display: grid; gap: 2px; }
  .switch .l { font-weight: 600; }
  .switch .h { font-size: 13px; color: var(--text-2); }
  .switch input { appearance: none; -webkit-appearance: none; flex: none; width: 52px; height: 32px; border-radius: 999px; background: rgba(var(--wh), 0.18); position: relative; cursor: pointer; transition: background 0.2s; }
  .switch input::after { content: ""; position: absolute; top: 3px; left: 3px; width: 26px; height: 26px; border-radius: 50%; background: #fff; box-shadow: var(--knob-shadow); transition: transform 0.2s; }
  .switch input:checked { background: var(--iris); }
  .switch input:checked::after { transform: translateX(20px); }
  :global(.danger) { background: linear-gradient(160deg, rgba(255,61,110,0.14), rgba(255,61,110,0.03)); }
  section.dz { margin-top: 2px; }
  .extras { display: grid; gap: 14px; }
</style>
