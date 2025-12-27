import { useEffect } from "react";

/**
 * Hook to scroll to the top of the page when the component mounts.
 * Use this on pages that should always start at the top when navigated to.
 */
export function useScrollTop() {
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);
}
