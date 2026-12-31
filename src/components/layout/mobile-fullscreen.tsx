"use client";

import { useEffect } from "react";

const FULLSCREEN_KEY = "portfolio:fullscreen-attempted";
const MOBILE_QUERY = "(max-width: 768px) and (pointer: coarse)";

/**
 * Mobile browsers only allow fullscreen from a user gesture, so a page cannot
 * hide the URL bar on load. On the first tap in a mobile viewport we ask for
 * fullscreen once per session; browsers that do not support fullscreen on the
 * root element (e.g. iOS Safari) simply ignore the request.
 */
export function MobileFullscreen() {
  useEffect(() => {
    if (!window.matchMedia(MOBILE_QUERY).matches) return;
    if (document.fullscreenEnabled === false) return;
    const root = document.documentElement;
    if (typeof root.requestFullscreen !== "function") return;

    try {
      if (window.sessionStorage.getItem(FULLSCREEN_KEY)) return;
    } catch {
      // Storage blocked: still attempt once per page load.
    }

    let attempted = false;
    const request = () => {
      if (attempted) return;
      attempted = true;
      window.removeEventListener("click", request, true);
      try {
        window.sessionStorage.setItem(FULLSCREEN_KEY, "1");
      } catch {
        // Ignore blocked storage.
      }
      if (document.fullscreenElement) return;
      root.requestFullscreen({ navigationUI: "hide" }).catch(() => {
        // Rejected (not supported / not allowed) — keep the normal browser UI.
      });
    };

    window.addEventListener("click", request, true);
    return () => window.removeEventListener("click", request, true);
  }, []);

  return null;
}
