<script lang="ts">
  import { t } from "../i18n/index.svelte";
  import { parseForeign, ImportTooLargeError, type ForeignImport } from "./index";
  import { readFileText } from "../io/files";
  import { GUIDE_APPS, type GuideAppId } from "./guide";
  import { isZipFile, readClueZip, zipNeedsPassword, zipErrorText, ZipImportError } from "./zip";
  import Glass from "../ui/Glass.svelte";
  import "../settings/form.css";

  /** Adds the parsed days to the app. Throws when saving fails. */
  let { onimport }: { onimport: (f: ForeignImport) => Promise<void> } = $props();

  let open = $state<GuideAppId | null>(null);
  let busy = $state(false);
  let msg = $state<{ ok: boolean; text: string } | null>(null);
  let fileInput = $state<HTMLInputElement>();
  /** A ZIP that waits for its password. */
  let zip = $state<File | null>(null);
  let password = $state("");

  function label(id: GuideAppId): string {
    return id === "other" ? t("Other app or spreadsheet") : GUIDE_APPS.find((a) => a.id === id)!.name;
  }

  function steps(id: GuideAppId): string[] {
    switch (id) {
      case "clue": return [
        t("In Clue, tap More, then Settings, then Download my data, then Request data."),
        t("Copy the password that the app shows. The email does not include it."),
        t("Open the email from Clue and download the file. The link expires after 72 hours."),
        t("Choose the ZIP file here and type the password. Ovavis opens it on this phone."),
      ];
      case "flo": return [
        t("In Flo, tap your avatar, then Help, then Contact us."),
        t("Send a message that asks for a data export as JSON."),
        t("Flo sends the file by email. It may send a password in a second email."),
        t("Flo does not publish how long this takes. If you get a ZIP file, you can choose it here."),
      ];
      case "drip": return [
        t("In drip, open Settings and find the Data section."),
        t("Export your data. drip gives you a CSV file."),
        t("Choose Signal as the destination and send the file to your Note to Self chat."),
        t("Open that chat and save the file on your phone."),
      ];
      case "mensinator": return [
        t("In Mensinator, open Settings and find the export option."),
        t("Export your data. Mensinator gives you a JSON file."),
        t("Save the file where you can find it on your phone."),
      ];
      default: return [
        t("Export your days as a CSV file from the other app or your spreadsheet."),
        t("Give the file a date column and a flow or period column. Use the words light, medium or heavy for the flow."),
      ];
    }
  }

  function toggle(id: GuideAppId) { open = open === id ? null : id; msg = null; zip = null; password = ""; }

  async function importText(name: string, text: string) {
    const found = await parseForeign(name, text);
    if (!found) return void (msg = { ok: false, text: t("The app does not recognize this file. Check that it is the export file from your old app. Pick the JSON, CSV or ZIP file, not a PDF.") });
    const n = found.data.days.length;
    if (!n) return void (msg = { ok: false, text: t("The file has no days to import. Export your data again and choose the new file.") });
    await onimport(found);
    let text2 = n === 1 ? t("Imported 1 day from {app}.", { app: found.source }) : t("Imported {n} days from {app}.", { n, app: found.source });
    if (found.skipped.length) text2 += " " + t("Skipped fields. {list}.", { list: found.skipped.join(", ") });
    msg = { ok: true, text: text2 };
    zip = null; password = "";
  }

  async function openZip(e: Event) {
    e.preventDefault();
    if (!zip || busy) return;
    busy = true; msg = null;
    try {
      await importText(zip.name, await readClueZip(zip, password));
    } catch (err) {
      msg = { ok: false, text: err instanceof ImportTooLargeError ? t(err.message) : zipErrorText(err) };
      if (err instanceof ZipImportError && err.reason !== "password") zip = null;
    } finally { busy = false; }
  }

  async function pick(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0];
    input.value = "";
    if (!f) return;
    busy = true; msg = null; zip = null; password = "";
    try {
      if (await isZipFile(f)) {
        if (await zipNeedsPassword(f)) { zip = f; return; }
        return await importText(f.name, await readClueZip(f));
      }
      await importText(f.name, await readFileText(f));
    } catch (err) {
      if (err instanceof ZipImportError) return void (msg = { ok: false, text: zipErrorText(err) });
      msg = { ok: false, text: err instanceof ImportTooLargeError ? t(err.message) : t("The import failed. Your data is unchanged. Try again or choose another file.") };
    } finally { busy = false; }
  }
</script>

<div class="guide">
  <h2 class="gh">{t("Coming from another app?")}</h2>
  <p class="s-hint">{t("Pick your old app to see how to get its export file. The file stays on this phone.")}</p>
  <input bind:this={fileInput} type="file" accept=".json,.csv,.txt,.zip,application/json,text/csv,text/plain,application/zip" hidden onchange={pick} />
  <ul class="apps">
    {#each GUIDE_APPS as a (a.id)}
      <li>
        <button class="row" type="button" aria-expanded={open === a.id} aria-controls={"guide-" + a.id} onclick={() => toggle(a.id)}>
          <span>{label(a.id)}</span><span class="chev" aria-hidden="true"></span>
        </button>
        {#if open === a.id}
          <div class="body" id={"guide-" + a.id}>
            <ol>{#each steps(a.id) as s}<li>{s}</li>{/each}</ol>
            <button class="s-btn primary block" type="button" disabled={busy} onclick={() => fileInput?.click()}>{busy && !zip ? t("Preparing") : t("Choose export file")}</button>
            {#if zip}
              <Glass pad="0">
                <form class="pw" onsubmit={openZip}>
                  <label for="zip-pw">{t("Password for {file}", { file: zip.name })}</label>
                  <input id="zip-pw" class="s-input" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" bind:value={password} required />
                  {#if msg}<p class={msg.ok ? "s-ok" : "s-err"} role="status">{msg.text}</p>{/if}
                  <p class="s-hint">{t("Clue shows this password in the app when you request the export. It is not in the email.")}</p>
                  <button class="s-btn primary block" type="submit" disabled={busy || !password}>{busy ? t("Preparing") : t("Open ZIP and import")}</button>
                </form>
              </Glass>
            {/if}
          </div>
        {/if}
      </li>
    {/each}
  </ul>
  {#if msg && !zip}<p class={msg.ok ? "s-ok" : "s-err"} role="status">{msg.text}</p>{/if}
</div>

<style>
  .guide { display: grid; gap: 10px; }
  .gh { margin: 0; font-size: 17px; font-weight: 650; }
  .apps { margin: 0; padding: 0; list-style: none; display: grid; gap: 6px; }
  .row {
    display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: 48px; padding: 8px 14px;
    border-radius: var(--r-s); border: 1px solid var(--glass-edge); background: var(--glass-fill); color: var(--text);
    font: inherit; font-weight: 600; cursor: pointer; text-align: left;
  }
  .chev { width: 8px; height: 8px; border-right: 2px solid var(--text-3); border-bottom: 2px solid var(--text-3); transform: rotate(45deg); transition: transform 0.2s; }
  .row[aria-expanded="true"] .chev { transform: rotate(-135deg); }
  .body { display: grid; gap: 12px; padding: 12px 4px 6px; }
  .pw { display: grid; gap: 8px; padding: 12px; }
  .pw label { font-weight: 600; font-size: 15px; overflow-wrap: anywhere; }
  .pw .s-hint { margin: 0; }
  ol { margin: 0; padding-left: 22px; display: grid; gap: 8px; color: var(--text-2); font-size: 15px; }
  @media (prefers-reduced-motion: reduce) { .chev { transition: none; } }
</style>
