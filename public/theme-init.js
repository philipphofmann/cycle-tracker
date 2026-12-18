// Runs before first paint, so the page opens in the saved look. Keep it in step with src/lib/ui/theme.ts and background.ts.
(function () {
  var d = document.documentElement;
  var theme = "auto", bg = "aurora";
  try {
    var t = localStorage.getItem("theme"), b = localStorage.getItem("bg");
    if (t === "light" || t === "dark" || t === "auto") theme = t;
    if (b === "rose" || b === "mint" || b === "iris" || b === "dusk" || b === "night" || b === "aurora") bg = b;
  } catch (e) { /* private mode */ }
  var mode = theme === "auto" ? (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark") : theme;
  d.dataset.theme = mode;
  d.dataset.bg = bg;
  var colors = {
    aurora: ["#170d22", "#fbfaf9"], rose: ["#2b0a13", "#fcdce3"], mint: ["#172b25", "#dff4ed"],
    iris: ["#211c3b", "#e5e1fa"], dusk: ["#2e2019", "#fce8dc"], night: ["#170d1f", "#f1effa"]
  };
  var m = document.querySelector('meta[name="theme-color"]');
  if (m) m.setAttribute("content", colors[bg][mode === "light" ? 1 : 0]);
})();
