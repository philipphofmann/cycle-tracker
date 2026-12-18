// Svelte action for the day card swipe. The math lives in daycardswipe.ts.
import { dragOffset, lockAxis, swipeStep } from "./daycardswipe";

export interface DayCardSwipe {
  /** False turns the gesture off. */
  enabled: boolean;
  /** True when the selected day can move by delta. */
  can: (delta: 1 | -1) => boolean;
  /** Called once per step. */
  onstep: (delta: 1 | -1) => void;
}

/** Put it on the card wrapper. The child with data-swipe-content slides. */
export function daycardswipe(node: HTMLElement, initial: DayCardSwipe) {
  let opts = initial;
  const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const content = () => node.querySelector<HTMLElement>("[data-swipe-content]");
  let id = -1, x0 = 0, y0 = 0, axis: "x" | "y" | null = null;

  function slideTo(px: number, ms: number) {
    const el = content();
    if (!el || calm()) return;
    el.style.transition = ms ? `transform ${ms}ms ease-out, opacity ${ms}ms ease-out` : "none";
    el.style.transform = px ? `translateX(${px}px)` : "";
    el.style.opacity = px ? String(Math.max(0.35, 1 - Math.abs(px) / 260)) : "";
  }
  function reset() { id = -1; axis = null; }
  function down(e: PointerEvent) {
    if (!opts.enabled || id !== -1 || (e.pointerType === "mouse" && e.button !== 0)) return;
    id = e.pointerId; x0 = e.clientX; y0 = e.clientY; axis = null;
  }
  function move(e: PointerEvent) {
    if (e.pointerId !== id) return;
    const dx = e.clientX - x0, dy = e.clientY - y0;
    if (!axis) {
      axis = lockAxis(dx, dy);
      if (axis === "x") { try { node.setPointerCapture(id); } catch { /* gone */ } }
      if (!axis) return;
    }
    if (axis === "x") slideTo(dragOffset(dx, opts.can(1), opts.can(-1)), 0);
  }
  function up(e: PointerEvent) {
    if (e.pointerId !== id) return;
    const was = axis, dx = e.clientX - x0;
    reset();
    if (was !== "x") return;
    // A swipe that started on a button must not also press it.
    node.addEventListener("click", stop, true);
    setTimeout(() => node.removeEventListener("click", stop, true), 50);
    const step = swipeStep(dx, node.clientWidth);
    if (step && opts.can(step)) {
      opts.onstep(step);
      try { navigator.vibrate?.(8); } catch { /* not allowed */ }
      slideTo(step > 0 ? 36 : -36, 0);
      void content()?.offsetWidth;
      slideTo(0, 180);
    } else {
      slideTo(0, 180);
    }
  }
  function stop(ev: Event) { ev.stopPropagation(); }
  function cancel(e: PointerEvent) {
    if (e.pointerId !== id) return;
    const was = axis;
    reset();
    if (was === "x") slideTo(0, 180);
  }

  node.addEventListener("pointerdown", down);
  node.addEventListener("pointermove", move);
  node.addEventListener("pointerup", up);
  node.addEventListener("pointercancel", cancel);
  return {
    update(next: DayCardSwipe) { opts = next; },
    destroy() {
      node.removeEventListener("pointerdown", down);
      node.removeEventListener("pointermove", move);
      node.removeEventListener("pointerup", up);
      node.removeEventListener("pointercancel", cancel);
    },
  };
}
