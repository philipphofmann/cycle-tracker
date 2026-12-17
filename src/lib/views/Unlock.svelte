<script lang="ts">
  import { app } from "../state/app.svelte";
  import { APP_NAME } from "../brand";
  import { WrongPassphrase } from "../core/vault";
  import Glass from "../ui/Glass.svelte";
  import "../settings/form.css";

  let pass = $state("");
  let error = $state("");
  let busy = $state(false);

  async function unlock(e: SubmitEvent) {
    e.preventDefault();
    if (!pass) return void (error = "Enter your passphrase.");
    busy = true;
    error = "";
    try {
      await app.unlock(pass);
    } catch (err) {
      error = err instanceof WrongPassphrase ? "That passphrase is wrong. Try again." : "The app could not open your data. Try again.";
      pass = "";
      busy = false;
    }
  }
</script>

<div class="wrap">
  <div class="mark" aria-hidden="true"></div>
  <h1 class="display">{APP_NAME}</h1>
  <Glass strong pad="22px">
    <form onsubmit={unlock}>
      <label class="s-field"><span class="s-label">Passphrase</span>
        <!-- svelte-ignore a11y_autofocus -->
        <input class="s-input" type="password" autocomplete="current-password" autofocus bind:value={pass} aria-invalid={error ? "true" : undefined} /></label>
      {#if error}<p class="s-err" role="alert">{error}</p>{/if}
      <button class="s-btn primary block" type="submit" disabled={busy}>{busy ? "Unlocking" : "Unlock"}</button>
    </form>
  </Glass>
</div>

<style>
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
</style>
