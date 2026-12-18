// Writes the flat favicon from the inlay geometry in concepts.js.
// Usage: node docs/brand/source/favicon.cjs public/favicon.svg
// The favicon differs from the app icon so that it reads at 16 px.
// 1. The ring is thicker. 2. The V is wider. 3. The gap is wider. 4. Each shape has one flat color.
const path = require("path");
global.window = {};
require(path.join(__dirname, "concepts.js"));
const G = window.GEO;

const out = process.argv[2];
if (!out) throw new Error("Give the output path, for example public/favicon.svg.");

// Ring radii, V stroke width, gap width, V tip and flat tip cut. Units are the 100 x 100 box.
const ro = 34.5, ri = 24.5, vw = 10, gap = 3, ay = 47, flat = 47.6;
const cx = 50, cy = 50, lx = 30, rx = 70, ty = 8;
const f = (p) => p.map((v) => +v.toFixed(2)).join(" ");

// The big C-shaped ring piece and the small piece between the arms. With n=1 each arc comes back as its two end points.
const [big, small] = G.cutRing(cx, cy, ro, ri, G.vee2(50, ay, lx, rx, ty, vw + 2 * gap, vw + 2 * gap), 1);
const bigPath = `M${f(big[0])}A${ro} ${ro} 0 1 1 ${f(big[1])}L${f(big[2])}A${ri} ${ri} 0 1 0 ${f(big[3])}Z`;
// The small piece has three points when the notch lies in the ring band, and four when it reaches into the hole.
const smallPath = small.length === 3
  ? `M${f(small[0])}A${ro} ${ro} 0 0 1 ${f(small[1])}L${f(small[2])}Z`
  : `M${f(small[0])}A${ro} ${ro} 0 0 1 ${f(small[1])}L${f(small[2])}A${ri} ${ri} 0 0 0 ${f(small[3])}Z`;
const ring = bigPath + smallPath;

// The V. Walk down the left outer edge, across the flat tip and up the right outer edge.
// Then follow the outer circle, go down to the notch, up the left inner edge and back along the circle.
const [TLo, Ao, TRo, TRi, N, TLi] = G.vee2(50, ay, lx, rx, ty, vw, vw);
const meet = (p, q) => {
  const dx = q[0] - p[0], dy = q[1] - p[1], fx = p[0] - cx, fy = p[1] - cy;
  const a = dx * dx + dy * dy, b = 2 * (fx * dx + fy * dy), c = fx * fx + fy * fy - ro * ro;
  const t = (-b - Math.sqrt(b * b - 4 * a * c)) / (2 * a);
  return [p[0] + t * dx, p[1] + t * dy];
};
const atY = (p, q, y) => {
  const t = (y - p[1]) / (q[1] - p[1]);
  return [p[0] + t * (q[0] - p[0]), y];
};
const P1 = meet(TLo, Ao), P2 = meet(TRo, Ao), P3 = meet(TRi, N), P4 = meet(TLi, N);
const vee = `M${f(P1)}L${f(atY(TLo, Ao, flat))}L${f(atY(TRo, Ao, flat))}L${f(P2)}A${ro} ${ro} 0 0 0 ${f(P3)}L${f(N)}L${f(P4)}A${ro} ${ro} 0 0 0 ${f(P1)}Z`;

require("fs").writeFileSync(
  out,
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="24" fill="#170d22"/><path d="${ring}" fill="#e3d8ff"/><path d="${vee}" fill="#ff3d6e"/></svg>\n`,
);
