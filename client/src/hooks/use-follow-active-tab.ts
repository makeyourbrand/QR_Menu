import { useEffect, useRef } from "react";

/**
 * Keeps the active category tab in view: every horizontal tab strip marked
 * with `data-cat-scroller` slides sideways so the tab with
 * `data-cat-id === activeId` sits in the middle. Only the strip moves, never
 * the page. `remountKey` re-runs it when a strip appears (e.g. sticky header).
 */
export function useFollowActiveTab(activeId: string, remountKey?: unknown) {
  const last = useRef<string>("");
  useEffect(() => {
    if (!activeId) return;
    const firstShow = last.current === "" || last.current === activeId;
    last.current = activeId;
    const raf = requestAnimationFrame(() => {
      document.querySelectorAll<HTMLElement>("[data-cat-scroller]").forEach((strip) => {
        const tab = strip.querySelector<HTMLElement>(`[data-cat-id="${CSS.escape(activeId)}"]`);
        if (!tab) return;
        const s = strip.getBoundingClientRect();
        const t = tab.getBoundingClientRect();
        const left = strip.scrollLeft + (t.left - s.left) - (s.width - t.width) / 2;
        const max = strip.scrollWidth - strip.clientWidth;
        strip.scrollTo({
          left: Math.max(0, Math.min(max, left)),
          behavior: firstShow ? "auto" : "smooth",
        });
      });
    });
    return () => cancelAnimationFrame(raf);
  }, [activeId, remountKey]);
}

/** When the page is scrolled to the very bottom, the last category is the one being read. */
export function useBottomIsLastCategory(
  lastId: string | undefined,
  onReach: (id: string) => void,
  disabled = false,
) {
  useEffect(() => {
    if (!lastId || disabled) return;
    const check = () => {
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) onReach(lastId);
    };
    window.addEventListener("scroll", check, { passive: true });
    return () => window.removeEventListener("scroll", check);
  }, [lastId, onReach, disabled]);
}
