/**
 * Server-safe preloader constants and the tiny pre-paint init script.
 * Kept free of React/GSAP imports so the root layout (a Server Component)
 * can inline the script without pulling client modules into the server graph.
 */

/** Shortest full display of the preloader, even when assets are ready earlier. */
export const PRELOADER_MIN_DURATION = 1200;
/** Safety cap: after this the gate opens with whatever is ready (poster fallback). */
export const PRELOADER_MAX_DURATION = 6000;
/** Inline-script watchdog in case the app JS never hydrates. */
export const PRELOADER_SAFETY_TIMEOUT = 12000;
/** One full preloader show per browser session. */
export const PRELOADER_SESSION_KEY = "portfolio:preloader-seen";
/** Seconds into the exit master timeline where the hero intro begins. */
export const HERO_INTRO_OFFSET = 0.3;

export const PRELOADER_REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Runs in <head> before first paint. Repeat visits in the same session and
 * reduced-motion visits skip the overlay entirely (CSS hides it before paint,
 * so there is no flash and no scroll lock). Everything else locks scrolling,
 * marks the session, and arms a watchdog that removes the overlay if the app
 * bundle never hydrates.
 */
export const PRELOADER_INIT_SCRIPT = `(function(){var root=document.documentElement;try{var reduce=window.matchMedia&&window.matchMedia(${JSON.stringify(
  PRELOADER_REDUCED_MOTION_QUERY,
)}).matches;var seen=false;try{seen=window.sessionStorage.getItem(${JSON.stringify(
  PRELOADER_SESSION_KEY,
)})==="1";}catch(e){}if(reduce||seen){root.dataset.preloader="skip";return;}try{window.sessionStorage.setItem(${JSON.stringify(
  PRELOADER_SESSION_KEY,
)},"1");}catch(e){}root.dataset.preloader="active";window.setTimeout(function(){var s=root.dataset.preloader;if(s==="active"||s==="revealing"){root.dataset.preloader="done";}},${PRELOADER_SAFETY_TIMEOUT});}catch(e){root.dataset.preloader="done";}})();`;
