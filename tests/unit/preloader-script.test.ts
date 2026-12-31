import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  PRELOADER_INIT_SCRIPT,
  PRELOADER_REDUCED_MOTION_QUERY,
  PRELOADER_SAFETY_TIMEOUT,
  PRELOADER_SESSION_KEY,
} from "@/lib/preloader-script";

type ScriptEnv = {
  reducedMotion?: boolean;
  storedSeen?: string | null;
  matchMediaThrows?: boolean;
};

/** Execute the pre-paint preloader script against a minimal browser stub. */
function runPreloaderScript(env: ScriptEnv = {}) {
  const dataset: Record<string, string> = {};
  const store = new Map<string, string>();
  if (env.storedSeen !== undefined && env.storedSeen !== null) {
    store.set(PRELOADER_SESSION_KEY, env.storedSeen);
  }
  const timeouts: Array<{ fn: () => void; delay: number }> = [];
  const windowStub = {
    matchMedia: vi.fn((query: string) => {
      if (env.matchMediaThrows) throw new Error("matchMedia blocked");
      return {
        matches: query === PRELOADER_REDUCED_MOTION_QUERY && !!env.reducedMotion,
      };
    }),
    sessionStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
    },
    setTimeout: (fn: () => void, delay: number) => {
      timeouts.push({ fn, delay });
      return timeouts.length;
    },
  };
  const documentStub = { documentElement: { dataset } };

  vi.stubGlobal("window", windowStub);
  vi.stubGlobal("document", documentStub);
  new Function(PRELOADER_INIT_SCRIPT)();

  return {
    dataset,
    store,
    timeouts,
    windowStub,
    /** Fire the watchdog callback(s) registered by the script. */
    fireWatchdog() {
      for (const t of timeouts) t.fn();
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("PRELOADER_INIT_SCRIPT", () => {
  it("shows the preloader on a first visit, marks the session, and arms the watchdog", () => {
    const env = runPreloaderScript();
    expect(env.dataset.preloader).toBe("active");
    expect(env.store.get(PRELOADER_SESSION_KEY)).toBe("1");
    expect(env.timeouts).toHaveLength(1);
    expect(env.timeouts[0].delay).toBe(PRELOADER_SAFETY_TIMEOUT);
  });

  it("skips the preloader on repeat visits in the same session", () => {
    const env = runPreloaderScript({ storedSeen: "1" });
    expect(env.dataset.preloader).toBe("skip");
    expect(env.timeouts).toHaveLength(0);
  });

  it("skips immediately when the user prefers reduced motion", () => {
    const env = runPreloaderScript({ reducedMotion: true });
    expect(env.dataset.preloader).toBe("skip");
    expect(env.store.has(PRELOADER_SESSION_KEY)).toBe(false);
    expect(env.timeouts).toHaveLength(0);
  });

  it("watchdog opens the gate if the app never hydrates", () => {
    const active = runPreloaderScript();
    active.fireWatchdog();
    expect(active.dataset.preloader).toBe("done");

    const revealing = runPreloaderScript();
    revealing.dataset.preloader = "revealing";
    revealing.fireWatchdog();
    expect(revealing.dataset.preloader).toBe("done");
  });

  it("watchdog does not override a visit that was skipped or already finished", () => {
    const skipped = runPreloaderScript({ storedSeen: "1" });
    skipped.fireWatchdog();
    expect(skipped.dataset.preloader).toBe("skip");

    const done = runPreloaderScript();
    done.dataset.preloader = "done";
    done.fireWatchdog();
    expect(done.dataset.preloader).toBe("done");
  });

  it("falls back to done when the environment throws during setup", () => {
    const env = runPreloaderScript({ matchMediaThrows: true });
    expect(env.dataset.preloader).toBe("done");
  });

  it("keeps the reduced-motion query in sync with the script", () => {
    expect(PRELOADER_INIT_SCRIPT).toContain(
      JSON.stringify(PRELOADER_REDUCED_MOTION_QUERY),
    );
    expect(PRELOADER_INIT_SCRIPT).toContain(
      JSON.stringify(PRELOADER_SESSION_KEY),
    );
  });
});
