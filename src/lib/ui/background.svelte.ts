// Keeps the background in step with the saved choice. It also follows a backup import.
import { app } from "../state/app.svelte";
import { applyBg, parseBg, type BackgroundId } from "./background";

export function startBgSync(): void {
  let prev: BackgroundId | undefined;
  $effect.root(() => {
    $effect(() => {
      // Wait for the vault. Until then the choice from localStorage stays.
      if (app.status !== "unlocked") return;
      const id = parseBg(app.extras["bg"]);
      applyBg(id, prev !== undefined && prev !== id);
      prev = id;
    });
  });
}
