// Keeps the theme in step with the saved choice. It also follows a backup import and the phone setting.
import { app } from "../state/app.svelte";
import { applyTheme, parseTheme, storedTheme, type ThemeChoice } from "./theme";

export function startThemeSync(): void {
  let prev: ThemeChoice | undefined;
  let current: ThemeChoice = storedTheme();
  // With Automatic, a change of the phone setting recolors the open app.
  matchMedia("(prefers-color-scheme: light)").addEventListener("change", () => {
    if (current === "auto") applyTheme("auto");
  });
  $effect.root(() => {
    $effect(() => {
      // Wait for the vault. Until then the choice from localStorage stays.
      if (app.status !== "unlocked") return;
      const choice = parseTheme(app.extras["theme"]);
      current = choice;
      applyTheme(choice, prev !== undefined && prev !== choice);
      prev = choice;
    });
  });
}
