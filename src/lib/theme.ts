export type Theme = "dark" | "light";

export const THEME_STORAGE_KEY = "theme";

/** Custom window event fired whenever the active theme changes in this tab. */
export const THEME_EVENT = "portfolio:themechange";

export function isTheme(value: unknown): value is Theme {
  return value === "dark" || value === "light";
}

/**
 * Runs in <head> before first paint: dark stays the default on a first visit
 * (regardless of OS preference); a stored choice wins on later visits.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="light"||t==="dark"){document.documentElement.dataset.theme=t;}}catch(e){}})();`;
