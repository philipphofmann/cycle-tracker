<script lang="ts">
  import { app } from "../state/app.svelte";
  import { t } from "../i18n/index.svelte";
  import { APP_NAME } from "../brand";
  import { WrongPassphrase } from "../core/vault";
  import Glass from "../ui/Glass.svelte";
  import "../settings/form.css";

  let pass = $state("");
  let error = $state("");
  let keyError = $state("");
  let busy = $state(false);
  const hasKey = app.hasPasskey;

  async function viaPasskey() {
    busy = true;
    error = keyError = "";
    try {
      await app.unlockWithPasskey();
    } catch {
      keyError = t("The passkey did not work. Enter your passphrase.");
      busy = false;
      document.getElementById("unlock-pass")?.focus();
    }
  }

  async function unlock(e: SubmitEvent) {
    e.preventDefault();
    if (!pass) return void (error = t("Enter your passphrase."));
    busy = true;
    error = "";
    try {
      await app.unlock(pass);
    } catch (err) {
      error = err instanceof WrongPassphrase ? t("That passphrase is wrong. Try again.") : t("The app could not open your data. Try again.");
      pass = "";
      busy = false;
    }
  }
</script>

<div class="wrap">
  <div class="mark" aria-hidden="true"></div>
  <h1 class="display">{APP_NAME}</h1>
  <Glass strong pad="22px">
    {#if hasKey}
      <button class="s-btn primary block key" type="button" disabled={busy} onclick={viaPasskey}>{t("Unlock with passkey")}</button>
      {#if keyError}<p class="s-err keyerr" role="alert">{keyError}</p>{/if}
      <p class="or" aria-hidden="true">{t("or")}</p>
    {/if}
    <form onsubmit={unlock}>
      <label class="s-field"><span class="s-label">{t("Passphrase")}</span>
        <!-- svelte-ignore a11y_autofocus -->
        <input id="unlock-pass" class="s-input" type="password" autocomplete="current-password" autofocus={!hasKey} bind:value={pass} aria-invalid={error ? "true" : undefined} /></label>
      {#if error}<p class="s-err" role="alert">{error}</p>{/if}
      <button class={hasKey ? "s-btn block" : "s-btn primary block"} type="submit" disabled={busy}>{busy ? t("Unlocking") : hasKey ? t("Unlock with passphrase") : t("Unlock")}</button>
    </form>
  </Glass>
</div>

<style>
  .or { display: flex; align-items: center; gap: 12px; margin: 16px 0 4px; font-size: 13px; color: var(--text-3); }
  .or::before, .or::after { content: ""; flex: 1; height: 1px; background: var(--glass-edge); }
  .wrap {
    min-height: 100dvh; max-width: 400px; margin: 0 auto; display: flex; flex-direction: column; justify-content: center; gap: 22px;
    padding: calc(var(--safe-top) + 24px) 20px calc(var(--safe-bottom) + 24px);
  }
  .mark {
    width: 72px; height: 72px; border-radius: 50%; align-self: center;
    background: radial-gradient(circle at 35% 30%, var(--pearl), var(--iris) 45%, var(--bloom) 100%);
    box-shadow: 0 0 60px -6px var(--bloom), inset 0 1px 0 rgba(255,255,255,0.6);
  }
  h1 { margin: 0; text-align: center; font-size: 44px; font-weight: 500; }
  form { display: grid; gap: 16px; }
  .key { margin-bottom: 16px; }
  .keyerr { margin: -4px 0 16px; }
</style>
