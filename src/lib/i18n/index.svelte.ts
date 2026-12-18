/**
 * Translations. The English text is the key, so a missing translation falls back to English.
 * Use t("Save day") in markup and code. Placeholders look like {n}: t("Period in {n} days", { n }).
 * Each area keeps its German strings in its own file in ./de, so several people can work at once.
 */
import { de } from "./de/index";

export type Lang = "en" | "de";
export type LangSetting = "auto" | Lang;

function detect(): Lang {
  const l = typeof navigator !== "undefined" ? navigator.language : "en";
  return l.toLowerCase().startsWith("de") ? "de" : "en";
}

const KEY = "lang";

function stored(): LangSetting {
  try {
    const v = localStorage.getItem(KEY);
    return v === "en" || v === "de" ? v : "auto";
  } catch { return "auto"; }
}

class I18n {
  /** Kept in localStorage, because the lock screen needs it before the vault opens. It holds no health data. */
  setting = $state<LangSetting>(typeof localStorage !== "undefined" ? stored() : "auto");
  set(v: LangSetting): void {
    this.setting = v;
    try { if (v === "auto") localStorage.removeItem(KEY); else localStorage.setItem(KEY, v); } catch { /* private mode */ }
    document.documentElement.lang = this.lang;
  }
  lang = $derived<Lang>(this.setting === "auto" ? detect() : this.setting);
  /** BCP 47 tag for Intl and toLocaleDateString. */
  locale = $derived(this.lang === "de" ? "de-DE" : "en-US");
}

export const i18n = new I18n();

const DICTS: Record<Lang, Record<string, string>> = { en: {}, de };

export function t(text: string, vars?: Record<string, string | number>): string {
  let out = DICTS[i18n.lang][text] ?? text;
  if (vars) out = out.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
  return out;
}

/** Formats an ISO day like "2026-12-18" in the current language. */
export function fmtDay(iso: string, opts: Intl.DateTimeFormatOptions): string {
  return new Date(iso + "T12:00").toLocaleDateString(i18n.locale, opts);
}
