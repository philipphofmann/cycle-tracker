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
    background: linear-gradient(160deg, rgba(255,255,255,0.10), rgba(255,255,255,0.03) 60%), var(--glass-fill);
    box-shadow:
      inset 0 1px 0 rgba(255,255,255,0.28),
      inset 0 -1px 0 rgba(255,255,255,0.06),
      var(--glass-shadow);
    isolation: isolate;
  }
  /* Only strong surfaces blur what lies behind them: the tab bar, sheets and sticky bars.
     Cards in the page sit on a still, already soft background, where blur changes nothing
     you can see but costs a lot while scrolling, mostly in Safari on iPhone. */
  .strong {
    -webkit-backdrop-filter: blur(var(--blur)) saturate(180%);
    backdrop-filter: blur(var(--blur)) saturate(180%);
  }
  .strong { background: linear-gradient(160deg, rgba(255,255,255,0.16), rgba(255,255,255,0.05) 60%), var(--glass-fill-strong); }
  /* Specular rim: a gradient border drawn with a mask. */
  .glass::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    padding: 1px;
    background: linear-gradient(140deg, rgba(255,255,255,0.55), rgba(255,255,255,0.06) 35%, rgba(255,255,255,0.02) 65%, rgba(255,255,255,0.28));
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#000 0 0) content-box exclude, linear-gradient(#000 0 0);
    pointer-events: none;
  }
  /* The refraction filter is costly. Only strong surfaces get it: the tab bar and sheets. */
  /* Phones get a cheaper glass. The gradient rim needs a mask, which costs an extra render pass per card,
     and the wide soft shadow is slow to paint while new parts of a long page scroll in. */
  @media (pointer: coarse) {
    .glass { box-shadow: inset 0 1px 0 rgba(255,255,255,0.28), inset 0 -1px 0 rgba(255,255,255,0.06), 0 8px 20px -12px rgba(5,0,15,0.7); }
    .glass::before { -webkit-mask: none; mask: none; background: none; padding: 0; border: 1px solid rgba(255,255,255,0.14); box-sizing: border-box; }
    .strong { -webkit-backdrop-filter: blur(14px) saturate(160%); backdrop-filter: blur(14px) saturate(160%); }
  }
  :global(html.refract) .glass.strong {
    backdrop-filter: blur(calc(var(--blur) * 0.8)) saturate(190%) url(#lg-refract);
  }
</style>
