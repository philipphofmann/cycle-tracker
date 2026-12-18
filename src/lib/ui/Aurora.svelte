<!--
  Moving color fields behind the glass. The first field takes the phase color.
  Also holds the SVG refraction filter that Chromium applies to glass.
-->
<script lang="ts">
  import { onMount } from "svelte";
  onMount(() => {
    // Only Chromium renders SVG filters inside backdrop-filter today.
    // Phones skip it. The filter reruns on every scroll frame under the fixed tab bar, which stutters on mobile GPUs.
    const phone = matchMedia("(pointer: coarse)").matches;
    if ("userAgentData" in navigator && !phone) document.documentElement.classList.add("refract");
  });
</script>

<div class="aurora" aria-hidden="true">
  <span class="f1"></span><span class="f2"></span><span class="f3"></span>
  <div class="grain"></div>
</div>

<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <filter id="lg-refract" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">
    <feTurbulence type="fractalNoise" baseFrequency="0.008 0.012" numOctaves="2" seed="7" result="n" />
    <feGaussianBlur in="n" stdDeviation="2" result="nb" />
    <feDisplacementMap in="SourceGraphic" in2="nb" scale="38" xChannelSelector="R" yChannelSelector="G" />
  </filter>
</svg>

<style>
  .aurora { position: fixed; inset: 0; overflow: hidden; z-index: -1; transform: translateZ(0); background: radial-gradient(120% 80% at 50% 0%, var(--ink-2), var(--ink) 70%); }
  /* The radial gradients are already soft, so the fields need no blur filter. The fields stay still.
     A moving backdrop forces every glass surface to re-blur on each frame, which made scrolling slow. */
  span { position: absolute; border-radius: 50%; opacity: var(--af1); }
  .f1 { width: 75vmax; height: 75vmax; left: -20vmax; top: -25vmax; background: radial-gradient(circle, var(--phase), transparent 65%); transition: background 1.2s; }
  .f2 { width: 60vmax; height: 60vmax; right: -25vmax; top: 20vh; background: radial-gradient(circle, var(--bloom), transparent 65%); opacity: var(--af2); }
  .f3 { width: 70vmax; height: 70vmax; left: -10vmax; bottom: -40vmax; background: radial-gradient(circle, var(--iris), transparent 65%); opacity: var(--af3); }
  .grain { position: absolute; inset: 0; opacity: 0.06; mix-blend-mode: overlay;
    background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='g'><feTurbulence baseFrequency='0.9' numOctaves='2'/></filter><rect width='100%' height='100%' filter='url(%23g)'/></svg>"); }
</style>
