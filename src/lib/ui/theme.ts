// Light or dark look. The choice is Automatic, Light or Dark. The colors live in src/app.css under :root[data-theme].
import { BACKGROUNDS, parseBg, themeColorFor } from "./background";

export const THEMES = [
  { id: "auto", label: "Automatic" },
  { id: "light", label: "Light mode" },
  { id: "dark", label: "Dark mode" },
] as const;

export type ThemeChoice = (typeof THEMES)[number]["id"];
export type ThemeMode = "light" | "dark";

export const DEFAULT_THEME: ThemeChoice = "auto";
export const THEME_KEY = "theme";

/** Returns a known theme choice. Anything else gives the default. */
export function parseTheme(v: unknown): ThemeChoice {
  return THEMES.find((x) => x.id === v)?.id ?? DEFAULT_THEME;
}

/** Reads the choice that the last session mirrored to localStorage. */
export function storedTheme(): ThemeChoice {
  try { return parseTheme(localStorage.getItem(THEME_KEY)); } catch { return DEFAULT_THEME; }
}

/** Turns the choice into light or dark. Automatic follows the phone. */
export function resolveTheme(choice: ThemeChoice): ThemeMode {
  if (choice === "auto") return matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  return choice;
}

/** Sets data-theme on html, mirrors the choice to localStorage and updates the theme-color meta. fade adds a short fade. */
export function applyTheme(choice: ThemeChoice, fade = false): void {
  const root = document.documentElement;
  const mode = resolveTheme(choice);
  root.dataset.theme = mode;
  try { localStorage.setItem(THEME_KEY, choice); } catch { /* private mode */ }
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeColorFor(parseBg(root.dataset.bg), mode));
  if (fade && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.querySelector(".aurora")?.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 250, easing: "ease-out" });  }
}
