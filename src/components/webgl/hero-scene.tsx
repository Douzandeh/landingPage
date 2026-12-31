"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CanvasTexture,
  Color,
  LinearFilter,
  LinearMipmapLinearFilter,
  MathUtils,
  SRGBColorSpace,
  WebGLRenderer,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
  type WebGLRendererParameters,
} from "three";
import { ChromeMaterial } from "@/components/webgl/chrome-material";
import { gsap } from "@/lib/gsap";
import { DURATION, EASE, toSeconds } from "@/lib/motion";
import type { Theme } from "@/lib/theme";

const BLOB_RADIUS = 1.5;
const BLOB_DETAIL = 32;
const ORBIT_RADIUS = 2.18;
const BASE_DISTORT = 0.3;

type HeroPalette = {
  highlight: string;
  accent: string;
  mid: string;
  deep: string;
};

type LightingPreset = {
  key: number;
  accent: number;
  rim: number;
  contrast: number;
  envIntensity: number;
};

/** Lighting levels per theme (light needs a darker band for chrome edges). */
const LIGHTING: Record<Theme, LightingPreset> = {
  dark: { key: 5, accent: 2.5, rim: 3.5, contrast: 0.4, envIntensity: 1.15 },
  light: { key: 5, accent: 1.6, rim: 2.5, contrast: 2, envIntensity: 1.1 },
};

function readToken(name: string, fallback: string) {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}

/** Read the poster/hero palette straight from the active theme's CSS tokens. */
function readHeroPalette(theme: Theme): HeroPalette {
  const dark = theme === "dark";
  return {
    highlight: readToken("--poster-highlight", dark ? "#f4efe2" : "#ffffff"),
    accent: readToken("--accent", dark ? "#ffb25c" : "#a64b08"),
    mid: readToken("--poster-mid", dark ? "#2b2b35" : "#ddd5c4"),
    deep: readToken("--poster-deep", dark ? "#08080b" : "#9c927f"),
  };
}

/** "#rrggbb" → "rgba(r, g, b, a)"; other color formats pass through. */
function withAlpha(color: string, alpha: number) {
  const hex = color.trim().replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(hex)) return color;
  const r = Number.parseInt(hex.slice(0, 2), 16);
  const g = Number.parseInt(hex.slice(2, 4), 16);
  const b = Number.parseInt(hex.slice(4, 6), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Equirectangular studio map sampled directly by ChromeMaterial (no PMREM
 * bake, no network HDR): bright "ceiling", mid-tone horizon, deep "floor", a
 * warm accent pool lower-front, a key highlight upper-left, and a rim glow
 * behind the object. Painting the light panels into the map keeps the hero
 * chunk small and avoids a heavy environment prefilter at first paint.
 */
function createStudioTexture(
  theme: Theme,
  palette: HeroPalette,
  lighting: LightingPreset,
): CanvasTexture {
  const dark = theme === "dark";
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const w = canvas.width;
    const h = canvas.height;

    // Base studio gradient: ceiling → horizon → floor.
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, palette.highlight);
    sky.addColorStop(0.42, palette.mid);
    sky.addColorStop(1, palette.deep);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);

    const paintBlob = (
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      color: string,
      alpha: number,
    ) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(rx, ry);
      const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      gradient.addColorStop(0, withAlpha(color, alpha));
      gradient.addColorStop(0.5, withAlpha(color, alpha * 0.55));
      gradient.addColorStop(1, withAlpha(color, 0));
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(0, 0, 1, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    };

    // Warm accent pool lower-front (u≈0.34 faces the camera).
    ctx.globalCompositeOperation = "lighter";
    paintBlob(
      w * 0.34,
      h * 0.66,
      w * 0.34,
      h * 0.34,
      palette.accent,
      dark ? 0.95 : 0.8,
    );

    // Bright key highlight upper-left-front (around u≈0.39, v≈0.30).
    paintBlob(
      w * 0.39,
      h * 0.3,
      w * 0.1,
      h * 0.14,
      palette.highlight,
      Math.min(0.95, (lighting.key / 5) * 0.95),
    );

    // Rim light from behind (u≈0 / 1 wraps around the seam).
    const rimAlpha = Math.min(0.85, (lighting.rim / 3.5) * 0.8);
    paintBlob(0, h * 0.42, w * 0.16, h * 0.22, palette.highlight, rimAlpha);
    paintBlob(w, h * 0.42, w * 0.16, h * 0.22, palette.highlight, rimAlpha);

    // Dark band carving the lower-left reflection (light needs it for edges).
    ctx.globalCompositeOperation = "source-over";
    const contrastAlpha = Math.min(0.75, lighting.contrast * 0.4);
    if (contrastAlpha > 0.01) {
      paintBlob(
        w * 0.33,
        h * 0.74,
        w * 0.17,
        h * 0.09,
        palette.deep,
        contrastAlpha,
      );
    }
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  // Power-of-two canvas: build mipmaps so the shader can sample blurrier LODs
  // (texture2D bias) for the soft chrome body.
  texture.generateMipmaps = true;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

type ChromeSceneProps = {
  theme: Theme;
  onReady?: () => void;
  /** Fired once every material's shader program has finished linking. */
  onCompiled?: () => void;
};

function ChromeScene({ theme, onReady, onCompiled }: ChromeSceneProps) {
  const rootRef = useRef<Group>(null);
  const materialRef = useRef<ChromeMaterial>(null);
  const satelliteRef = useRef<Mesh>(null);
  const satelliteMaterialRef = useRef<MeshBasicMaterial>(null);
  const ringMaterialRef = useRef<MeshBasicMaterial>(null);
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const camera = useThree((state) => state.camera);

  const palette = useMemo(() => readHeroPalette(theme), [theme]);
  const lighting = LIGHTING[theme];
  // Paint the studio map once per theme; the chrome shader samples it
  // directly (sharp + blurred lobes) instead of baking a PMREM environment.
  const studioTexture = useMemo(
    () => createStudioTexture(theme, palette, lighting),
    [theme, palette, lighting],
  );
  useEffect(() => () => studioTexture.dispose(), [studioTexture]);

  const [material] = useState(
    () =>
      new ChromeMaterial({
        color: palette.highlight,
        envMap: studioTexture,
        envMapIntensity: lighting.envIntensity,
        distort: BASE_DISTORT,
      }),
  );
  useEffect(() => () => material.dispose(), [material]);
  // Theme switch: swap in the freshly painted studio map and intensity.
  useEffect(() => {
    material.setEnvironment(studioTexture, lighting.envIntensity);
  }, [material, studioTexture, lighting]);
  // Light-theme chrome reads better with a muted-metal ring; dark theme keeps
  // the bright silver ring.
  const ringColor = theme === "dark" ? palette.highlight : palette.deep;
  // Material colors are driven by GSAP (effect below), so React only applies
  // the initial palette; later theme switches tween from the current color
  // instead of snapping to the new one.
  const [initialColors] = useState(() => ({
    blob: palette.highlight,
    accent: palette.accent,
    ring: ringColor,
  }));

  // Pointer position over the whole viewport (-1..1), tracked outside R3F so
  // the object reacts anywhere on the hero, not only over the canvas.
  const pointerRef = useRef({ x: 0, y: 0 });
  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      pointerRef.current.x = (event.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = (event.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  // Link every shader program without blocking the main thread. The first real
  // draw of a program makes Three query its uniforms, which forces the GPU
  // process to finish linking synchronously (hundreds of ms on a cold cache).
  // `compileAsync` polls KHR_parallel_shader_compile instead, and the Canvas
  // only starts rendering once the programs are ready (see `frameloop`).
  useEffect(() => {
    let cancelled = false;
    let finished = false;
    const finish = () => {
      if (cancelled || finished) return;
      finished = true;
      onCompiled?.();
    };
    gl.compileAsync(scene, camera).then(finish, finish);
    // Safety net: if compilation can never be confirmed, render anyway.
    const timer = window.setTimeout(finish, 4000);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [gl, scene, camera, onCompiled]);

  // Theme switch: tween the chrome, satellite, and ring colors with GSAP.
  // The studio map is repainted per palette above; React only applies the
  // initial material colors (state below) and GSAP owns every later change.
  useEffect(() => {
    const duration = toSeconds(DURATION.cinematic);
    const targets: Array<[Color | undefined, string]> = [
      [materialRef.current?.color, palette.highlight],
      [satelliteMaterialRef.current?.color, palette.accent],
      [ringMaterialRef.current?.color, ringColor],
    ];
    const tweens = targets.flatMap(([color, hex]) => {
      if (!color) return [];
      const target = new Color(hex);
      return [
        gsap.to(color, {
          r: target.r,
          g: target.g,
          b: target.b,
          duration,
          ease: EASE.swift,
          overwrite: true,
        }),
      ];
    });
    return () => tweens.forEach((tween) => tween.kill());
  }, [palette, ringColor]);

  const framesRendered = useRef(0);
  const readyFired = useRef(false);
  const scrollProgress = useRef(0);
  const smoothed = useRef({ x: 0, y: 0 });

  useFrame((state, delta) => {
    const root = rootRef.current;
    const material = materialRef.current;
    if (!root || !material) return;

    // Report readiness after a few frames so the environment map and the
    // first chrome frame are actually on screen (Phase 7 preloader gate).
    framesRendered.current += 1;
    if (!readyFired.current && framesRendered.current >= 3) {
      readyFired.current = true;
      onReady?.();
    }

    const dt = Math.min(delta, 0.1);
    const t = state.clock.elapsedTime;
    // Drive the liquid-chrome noise (formerly handled by Drei's material).
    material.time = t * 1.1;
    // Frame-rate independent smoothing.
    const ease = 1 - Math.exp(-dt * 3.2);

    // Scroll progress through the hero (0 at top, 1 once it has scrolled past).
    const targetScroll = MathUtils.clamp(
      window.scrollY / (window.innerHeight || 1),
      0,
      1,
    );
    scrollProgress.current = MathUtils.lerp(
      scrollProgress.current,
      targetScroll,
      ease,
    );
    const sp = scrollProgress.current;

    // Smoothed pointer over the viewport.
    const pointer = pointerRef.current;
    smoothed.current.x = MathUtils.lerp(smoothed.current.x, pointer.x, ease);
    smoothed.current.y = MathUtils.lerp(smoothed.current.y, pointer.y, ease);
    const px = smoothed.current.x;
    const py = smoothed.current.y;

    // Pointer tilt + gentle idle sway.
    root.rotation.y = px * 0.55 + Math.sin(t * 0.35) * 0.16;
    root.rotation.x = py * 0.4 + Math.cos(t * 0.28) * 0.08;

    // Scroll: the object sinks, rolls, and shrinks as the hero leaves.
    root.position.y = -sp * 0.9 + Math.sin(t * 0.9) * 0.05;
    root.rotation.z = sp * 0.35;
    root.scale.setScalar(1 - sp * 0.12);

    // Liquid morph: calmer at rest, livelier with pointer movement and scroll.
    const energy = Math.min(Math.abs(px) + Math.abs(py), 2) * 0.5;
    const targetDistort = BASE_DISTORT + energy * 0.08 + sp * 0.1;
    material.distort = MathUtils.lerp(material.distort, targetDistort, ease);

    // Satellite travelling along the orbit ellipse.
    if (satelliteRef.current) {
      const orbit = t * 0.35;
      satelliteRef.current.position.set(
        Math.cos(orbit) * ORBIT_RADIUS,
        Math.sin(orbit) * ORBIT_RADIUS,
        0,
      );
    }
  });

  return (
    <group ref={rootRef}>
      <mesh>
        <icosahedronGeometry args={[BLOB_RADIUS, BLOB_DETAIL]} />
        <primitive
          ref={materialRef}
          object={material}
          attach="material"
          color={initialColors.blob}
          envMapIntensity={lighting.envIntensity}
          distort={BASE_DISTORT}
        />
      </mesh>

      {/* Orbital ring + accent satellite, echoing the static poster. */}
      <group rotation={[1.2, 0.12, -0.24]}>
        <mesh>
          <torusGeometry args={[ORBIT_RADIUS, 0.007, 8, 180]} />
          <meshBasicMaterial
            ref={ringMaterialRef}
            color={initialColors.ring}
            transparent
            opacity={0.55}
            toneMapped={false}
          />
        </mesh>
        <mesh ref={satelliteRef} position={[ORBIT_RADIUS, 0, 0]}>
          <sphereGeometry args={[0.05, 16, 16]} />
          <meshBasicMaterial
            ref={satelliteMaterialRef}
            color={initialColors.accent}
            toneMapped={false}
          />
        </mesh>
      </group>
    </group>
  );
}

/**
 * Renderer factory passed to R3F's <Canvas gl={...}>. By default Three links
 * every shader program synchronously to read its info log (debug.checkShaderErrors),
 * which blocks the main thread for hundreds of milliseconds on a cold GPU
 * cache. Production builds skip that check; real failures still fall back to
 * the poster through the error boundary and the context-loss listener.
 */
function createRenderer(defaults: WebGLRendererParameters) {
  const renderer = new WebGLRenderer(defaults);
  renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
  return renderer;
}

export type HeroSceneProps = {
  theme: Theme;
  /** Pause the render loop when the hero is offscreen or the tab is hidden. */
  active: boolean;
  /** Fired once the first frames (environment + chrome) are on screen. */
  onReady?: () => void;
  /** Fired on WebGL context loss so the caller can fall back to the poster. */
  onFailure?: () => void;
};

/**
 * Heavy, lazily imported hero scene (Three + R3F live only in this chunk).
 * Transparent canvas over the hero backdrop; pointer/scroll/theme aware.
 */
export function HeroScene({ theme, active, onReady, onFailure }: HeroSceneProps) {
  // R3F calls gl.forceContextLoss() when its canvas unmounts, which fires
  // `webglcontextlost` on our own teardown. Track mounted state and re-check
  // after the current task so an intentional unmount (e.g. live reduced-motion
  // toggle) is ignored and the scene can mount again later.
  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  // The first frame is held back until ChromeScene reports that all shader
  // programs are linked (async compile), so mounting the scene never stalls
  // the main thread on a synchronous shader link.
  const [canRender, setCanRender] = useState(false);
  const handleCompiled = useCallback(() => setCanRender(true), []);

  return (
    <Canvas
      frameloop={active && canRender ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 7.5], fov: 35, near: 0.1, far: 40 }}
      gl={createRenderer}
      onCreated={({ gl }) => {
        // R3F does not listen for context loss; fall back to the poster once.
        gl.domElement.addEventListener(
          "webglcontextlost",
          (event) => {
            event.preventDefault();
            queueMicrotask(() => {
              if (aliveRef.current) onFailure?.();
            });
          },
          { once: true },
        );
      }}
    >
      <ChromeScene
        theme={theme}
        onReady={onReady}
        onCompiled={handleCompiled}
      />
    </Canvas>
  );
}
