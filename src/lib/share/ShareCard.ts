// Draws the share card on a canvas. It shows the phase, the cycle day and the days until the next
// period. It holds no other data. Colors come from the CSS variables, with the same values as fallback.

import type { DayInfo, Phase } from "../core/cycles";
import { t } from "../i18n/index.svelte";
import { PHASE_COLOR, PHASE_LABEL } from "../ui/phase";

export interface CardText {
  phase: string;
  day: string | null;
  until: string | null;
}

/** The words on the card. Pure, so tests can check them. */
export function cardText(info: Pick<DayInfo, "phase" | "cycleDay" | "daysUntilPeriod">): CardText {
  const phase = info.phase === "unknown" ? t("No cycle yet") : t(PHASE_LABEL[info.phase]);
  const day = info.cycleDay != null ? t("Day {n}", { n: info.cycleDay }) : null;
  const n = info.daysUntilPeriod;
  let until: string | null = null;
  if (n != null) {
    if (n === 0) until = t("Period expected today");
    else if (n === 1) until = t("Period in 1 day");
    else if (n > 1) until = t("Period in {n} days", { n });
    else until = n === -1 ? t("Period is 1 day late") : t("Period is {n} days late", { n: -n });
  }
  return { phase, day, until };
}

const FALLBACK: Record<string, string> = {
  "--ink": "#170d22", "--ink-2": "#24142f", "--text": "#f7eef8", "--bloom": "#ff3d6e", "--bloom-soft": "#ff8fab",
  "--iris": "#8f7bff", "--pearl": "#e3d8ff", "--apricot": "#ffb38a", "--mint": "#7ce0c3",
};

function cssVar(name: string): string {
  const v = typeof document !== "undefined" ? getComputedStyle(document.documentElement).getPropertyValue(name).trim() : "";
  return v || FALLBACK[name] || "#ffffff";
}

function phaseColor(phase: Phase): string {
  const m = /var\((--[a-z-]+)\)/.exec(PHASE_COLOR[phase]);
  return m ? cssVar(m[1]) : "#8f7bff";
}

const SIZE = 1080;

/** Draws the card and returns it as a PNG. */
export async function renderShareCard(info: Pick<DayInfo, "phase" | "cycleDay" | "daysUntilPeriod">): Promise<Blob> {
  const c = document.createElement("canvas");
  c.width = c.height = SIZE;
  const g = c.getContext("2d");
  if (!g) throw new Error("Canvas is not available.");
  const txt = cardText(info);
  const color = phaseColor(info.phase);
  const ui = getComputedStyle(document.documentElement).getPropertyValue("--font-ui").trim() || "system-ui, sans-serif";
  const display = getComputedStyle(document.documentElement).getPropertyValue("--font-display").trim() || "ui-serif, Georgia, serif";

  // Night plum base.
  const bg = g.createLinearGradient(0, 0, SIZE, SIZE);
  bg.addColorStop(0, cssVar("--ink-2"));
  bg.addColorStop(1, cssVar("--ink"));
  g.fillStyle = bg;
  g.fillRect(0, 0, SIZE, SIZE);

  // Color field in the phase color.
  const glow = g.createRadialGradient(SIZE * 0.72, SIZE * 0.22, 0, SIZE * 0.72, SIZE * 0.22, SIZE * 0.7);
  glow.addColorStop(0, color + "88");
  glow.addColorStop(1, color + "00");
  g.fillStyle = glow;
  g.fillRect(0, 0, SIZE, SIZE);

  // Glass panel.
  const x = 90, y = 190, w = SIZE - 180, h = SIZE - 380, r = 72;
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  const fill = g.createLinearGradient(x, y, x + w, y + h);
  fill.addColorStop(0, "rgba(255,255,255,0.16)");
  fill.addColorStop(0.6, "rgba(255,255,255,0.05)");
  g.fillStyle = fill;
  g.fill();
  const rim = g.createLinearGradient(x, y, x + w, y + h);
  rim.addColorStop(0, "rgba(255,255,255,0.55)");
  rim.addColorStop(0.4, "rgba(255,255,255,0.08)");
  rim.addColorStop(1, "rgba(255,255,255,0.25)");
  g.strokeStyle = rim;
  g.lineWidth = 3;
  g.stroke();

  // Phase dot and name.
  g.textBaseline = "alphabetic";
  g.fillStyle = color;
  g.beginPath();
  g.arc(x + 80, y + 120, 18, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = cssVar("--text");
  g.font = `600 52px ${ui}`;
  g.fillText(txt.phase, x + 120, y + 138, w - 180);

  // Cycle day.
  if (txt.day) {
    g.font = `400 190px ${display}`;
    g.fillText(txt.day, x + 70, y + 380, w - 140);
  }
  if (txt.until) {
    g.fillStyle = "rgba(247,238,248,0.72)";
    g.font = `500 56px ${ui}`;
    g.fillText(txt.until, x + 74, y + h - 90, w - 140);
  }
  return new Promise((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error("The card could not be drawn."))), "image/png"));
}
