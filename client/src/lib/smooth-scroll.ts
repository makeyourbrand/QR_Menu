// Smooth scrolling for the marketing site, with a soft "rubber band" bounce at the top and bottom
// and a slight overshoot when jumping to a section. Desktop mouse/trackpad only: phones keep
// their native scrolling (iPhone already bounces; Android has its own stretch effect).
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import { useEffect } from "react";

let lenis: Lenis | null = null;

const reduced = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** easeOutBack: runs a little past the target, then settles back. */
const overshoot = (t: number) => {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

/** Scroll to an element (used by in-page links). Falls back to native smooth scrolling. */
export function scrollToEl(el: HTMLElement) {
  if (lenis) {
    lenis.scrollTo(el, { duration: 1.15, easing: overshoot });
  } else {
    el.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
  }
}

export function scrollToTop(immediate = false) {
  if (lenis) lenis.scrollTo(0, { immediate });
  else window.scrollTo(0, 0);
}

function setupBounce(root: HTMLElement) {
  const targets = () => Array.from(root.querySelectorAll<HTMLElement>(":scope > main, :scope > footer"));
  const MAX = 90; // furthest the page stretches, in px
  let pull = 0; // accumulated wheel distance past the edge
  let settle: number | undefined;

  const apply = (px: number, spring: boolean) => {
    for (const el of targets()) {
      el.style.transition = spring ? "transform .7s cubic-bezier(.34,1.56,.64,1)" : "transform .08s linear";
      el.style.transform = px ? `translate3d(0, ${px.toFixed(1)}px, 0)` : "";
    }
  };

  const onWheel = (e: WheelEvent) => {
    if (!lenis || e.ctrlKey) return;
    const atTop = lenis.scroll <= 0.5 && e.deltaY < 0;
    const atBottom = lenis.scroll >= lenis.limit - 0.5 && e.deltaY > 0;
    if (!atTop && !atBottom) {
      if (pull) {
        pull = 0;
        apply(0, true);
      }
      return;
    }
    pull += -e.deltaY;
    const sign = Math.sign(pull);
    const px = sign * MAX * (1 - Math.exp(-Math.abs(pull) / 260)); // rubber band
    apply(px, false);
    window.clearTimeout(settle);
    settle = window.setTimeout(() => {
      pull = 0;
      apply(0, true); // spring back, slightly past rest, then settle
    }, 110);
  };

  window.addEventListener("wheel", onWheel, { passive: true });
  return () => {
    window.removeEventListener("wheel", onWheel);
    window.clearTimeout(settle);
    for (const el of targets()) {
      el.style.transform = "";
      el.style.transition = "";
    }
  };
}

/** Turn on smooth scrolling while a marketing page is mounted. */
export function useSmoothScroll(rootSelector = ".mab") {
  useEffect(() => {
    if (typeof window === "undefined" || reduced()) return;
    lenis = new Lenis({ lerp: 0.085, wheelMultiplier: 0.95, smoothWheel: true });
    let raf = 0;
    const loop = (t: number) => {
      lenis?.raf(t);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    const root = document.querySelector<HTMLElement>(rootSelector);
    const stopBounce = root ? setupBounce(root) : undefined;
    return () => {
      cancelAnimationFrame(raf);
      stopBounce?.();
      lenis?.destroy();
      lenis = null;
    };
  }, [rootSelector]);
}
