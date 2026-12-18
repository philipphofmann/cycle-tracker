// Background choices for the app. The glow colors live in src/app.css under [data-bg].

export const BACKGROUNDS = [
  { id: "aurora", label: "Aurora", themeColor: "#170d22", themeColorLight: "#fbfaf9" },
  { id: "rose", label: "Rosé", themeColor: "#2b0a13", themeColorLight: "#fcdce3" },
  { id: "mint", label: "Mint", themeColor: "#172b25", themeColorLight: "#dff4ed" },
  { id: "iris", label: "Iris", themeColor: "#211c3b", themeColorLight: "#e5e1fa" },
  { id: "dusk", label: "Dusk", themeColor: "#2e2019", themeColorLight: "#fce8dc" },
  { id: "night", label: "Night", themeColor: "#170d1f", themeColorLight: "#f1effa" },
] as const;

export type BackgroundId = (typeof BACKGROUNDS)[number]["id"];

export const DEFAULT_BG: BackgroundId = "aurora";
export const BG_KEY = "bg";

/** Returns a known background id. Anything else gives the default. */
export function parseBg(v: unknown): BackgroundId {
  return BACKGROUNDS.find((b) => b.id === v)?.id ?? DEFAULT_BG;
}

export function themeColorFor(id: BackgroundId, mode: "light" | "dark" = "dark"): string {
  const b = BACKGROUNDS.find((x) => x.id === id)!;
  return mode === "light" ? b.themeColorLight : b.themeColor;
}

/** Reads the choice that the last session mirrored to localStorage. */
export function storedBg(): BackgroundId {
  try { return parseBg(localStorage.getItem(BG_KEY)); } catch { return DEFAULT_BG; }
}

/** Sets data-bg on html, mirrors it to localStorage and updates the theme-color meta. fade adds a short fade. */
export function applyBg(id: BackgroundId, fade = false): void {
  const root = document.documentElement;
  root.dataset.bg = id;
  try { localStorage.setItem(BG_KEY, id); } catch { /* private mode */ }
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", themeColorFor(id, root.dataset.theme === "light" ? "light" : "dark"));
  if (fade && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    document.querySelector(".aurora")?.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 250, easing: "ease-out" });
  }
}
