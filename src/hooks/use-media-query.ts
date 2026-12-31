"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Live media-query subscription. SSR/prerender returns `false`, then hydrates
 * with the real match and stays in sync when the query flips (e.g. resizing,
 * rotating a device, or toggling `prefers-reduced-motion`).
 */
export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );
  const getSnapshot = useCallback(
    () => window.matchMedia(query).matches,
    [query],
  );

  return useSyncExternalStore(subscribe, getSnapshot, () => false);
}
