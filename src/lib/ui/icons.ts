/** Line icons drawn for this app. Each icon is a list of SVG path strings on a 24 by 24 grid. Draw them with stroke and no fill. */

const r = (n: number) => Math.round(n * 100) / 100;

/** A drop with its tip at (cx, top). s scales the 15 by 21 base shape. */
function drop(cx: number, top: number, s: number): string {
  const w = 7.5 * s, h1 = 9.5 * s, h2 = 15.7 * s, rr = 7.5 * s;
  return `M${r(cx)} ${r(top)}C${r(cx)} ${r(top)} ${r(cx - w)} ${r(top + h1)} ${r(cx - w)} ${r(top + h2)}a${r(rr)} ${r(rr)} 0 0 0 ${r(2 * rr)} 0C${r(cx + w)} ${r(top + h1)} ${r(cx)} ${r(top)} ${r(cx)} ${r(top)}Z`;
}

/** Flow levels. Spotting is one small drop. Light is one drop, medium two, heavy three. */
export const FLOW_ICONS: Record<string, string[]> = {
  none: ["M12 4.5a7.5 7.5 0 1 0 0 15 7.5 7.5 0 0 0 0-15Z", "M6.7 17.3L17.3 6.7"],
  spotting: [drop(12, 8, 0.45)],
  light: [drop(12, 3.5, 0.8)],
  medium: [drop(7.5, 6, 0.6), drop(16.5, 6, 0.6)],
  heavy: [drop(5.2, 8, 0.42), drop(12, 8, 0.42), drop(18.8, 8, 0.42)],
};

/** Category icons by category id. */
export const CATEGORY_ICONS: Record<string, string[]> = {
  pain: ["M13 3L5 13.5h6L10 21l8-10.5h-6L13 3Z"],
  mood: ["M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z", "M8.2 14.2c1 1.6 2.3 2.3 3.8 2.3s2.8-.7 3.8-2.3", "M9 9.5v.6M15 9.5v.6"],
  energy: ["M3.5 8h14a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-14a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z", "M21 10.5v3", "M6.5 11v2M9.5 11v2M12.5 11v2"],
  sleep: ["M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"],
  body: ["M12 3a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5Z", "M7.5 20.5v-6.2a4.5 4.5 0 0 1 9 0v6.2"],
  digestion: ["M8 3.5c3.5 0 6 1.2 6 3.5S8 9 8 11.5s6 1.5 6 4S11 20.5 8 20.5"],
  discharge: [drop(12, 3, 0.9), "M9.3 16.3a3 3 0 0 0 2.2 2.1"],
  sex: ["M12 20s-7.5-4.6-7.5-10.2A4.2 4.2 0 0 1 12 7.4a4.2 4.2 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20Z"],
  tests: ["M8.5 3h7v18h-7Z", "M8.5 8.5h7", "M11 12.5h2M11 16h2"],
  meds: ["M10.5 20.5a4.6 4.6 0 0 1-6.5-6.5l9-9a4.6 4.6 0 0 1 6.5 6.5l-9 9Z", "M8.5 8.5l7 7"],
  activity: ["M3 12h4l2.5-6 4 12 2.5-6H21"],
  peri: ["M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z", "M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M18.7 5.3l-1.8 1.8M7.1 16.9l-1.8 1.8"],
  products: ["M8 3.5h8A2.5 2.5 0 0 1 18.5 6v12a2.5 2.5 0 0 1-2.5 2.5H8A2.5 2.5 0 0 1 5.5 18V6A2.5 2.5 0 0 1 8 3.5Z", "M10 8.5h4v7h-4Z"],
  skin: ["M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z", "M18.5 16.5v3.5M16.8 18.2h3.4"],
  mind: ["M7.5 16.5a4 4 0 0 1-.6-7.9 5.2 5.2 0 0 1 9.8-.7 4 4 0 0 1 .3 8.6Z", "M9 20.2h.01M6.2 21.5h.01"],
  ailment: ["M4.5 8h15v11.5h-15Z", "M9 8V5h6v3", "M12 11.5v5M9.5 14h5"],
  sleephours: ["M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z", "M12 8v4.5l3 1.8"],
  supplements: ["M9 3.5h6v3H9Z", "M8.5 6.5h7a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-7a1 1 0 0 1-1-1v-12a1 1 0 0 1 1-1Z", "M7.5 12h9"],
  vulva: ["M12 4c3.5 3 5.5 6 5.5 9a5.5 5.5 0 0 1-11 0c0-3 2-6 5.5-9Z", "M12 9.5v8"],
  urine: ["M7 3.5h10", "M8 3.5l.8 15.5a1.5 1.5 0 0 0 1.5 1.5h3.4a1.5 1.5 0 0 0 1.5-1.5L16 3.5", "M8.4 11h7.2"],
};

/** Fallback for custom categories. */
export const DEFAULT_ICON: string[] = ["M12 5v14M5 12h14"];
