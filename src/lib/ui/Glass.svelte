<!--
  Glass surface. Every browser gets blur and saturation with a specular edge.
  Strong surfaces in Chromium also get light refraction through the SVG filter in Aurora.svelte.
-->
<script lang="ts">
  import type { Snippet } from "svelte";
  let { children, strong = false, radius = "var(--r-m)", pad = "16px", class: cls = "", ...rest }:
    { children: Snippet; strong?: boolean; radius?: string; pad?: string; class?: string; [k: string]: unknown } = $props();
</script>

<div class="glass {cls}" class:strong style:--r={radius} style:--pad={pad} {...rest}>
  {@render children()}
</div>

<style>
  .glass {
    position: relative;
    border-radius: var(--r);
    padding: var(--pad);
    background: var(--gl-sheen), var(--gl-fill);
    box-shadow: var(--gl-hi), var(--glass-shadow);
  }
  /* Only strong surfaces blur what lies behind them: the tab bar, sheets and sticky bars.
     Cards in the page sit on a still, already soft background, where blur changes nothing
     you can see but costs a lot while scrolling, mostly in Safari on iPhone. */
  .strong {
    -webkit-backdrop-filter: blur(var(--blur)) var(--gl-sat);
    backdrop-filter: blur(var(--blur)) var(--gl-sat);
  }
  .strong { background: var(--gl-sheen-strong), var(--gl-fill-strong); }
  /* Specular rim: a gradient border drawn with a mask. */
  .glass::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    padding: 1px;
    background: var(--gl-rim);
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    mask-composite: exclude;
    pointer-events: none;
  }
  /* The refraction filter is costly. Only strong surfaces get it: the tab bar and sheets. */
  /* Phones get a cheaper glass. The gradient rim needs a mask, which costs an extra render pass per card,
     and the wide soft shadow is slow to paint while new parts of a long page scroll in. */
  @media (pointer: coarse) {
    .glass { box-shadow: var(--gl-hi), var(--glass-shadow-sm); }
    .glass::before { -webkit-mask: none; mask: none; background: none; padding: 0; border: 1px solid var(--glass-line); box-sizing: border-box; }
    .strong { -webkit-backdrop-filter: blur(14px) var(--gl-sat-c); backdrop-filter: blur(14px) var(--gl-sat-c); }
  }
  :global(html.refract) .glass.strong {
    backdrop-filter: blur(calc(var(--blur) * 0.8)) var(--gl-sat-r) url(#lg-refract);
  }
</style>
