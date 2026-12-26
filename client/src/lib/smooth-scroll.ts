// In-page scrolling helpers (native browser scrolling, no custom animation).
const reduced = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Scroll to an element (respects the CSS scroll-margin under the fixed nav). */
export function scrollToEl(el: HTMLElement) {
  el.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
}

export function scrollToTop() {
  window.scrollTo(0, 0);
}
