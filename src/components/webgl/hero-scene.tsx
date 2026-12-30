"use client";

import { Environment, Lightformer, MeshDistortMaterial } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  BackSide,
  CanvasTexture,
  Color,
  MathUtils,
  SRGBColorSpace,
  type Group,
  type Mesh,
  type MeshBasicMaterial,
  type MeshStandardMaterial,
} from "three";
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

/** Lighting levels per theme (light needs a darker band for chrome edges). */
const LIGHTING: Record<
  Theme,
  {
    key: number;
    accent: number;
    rim: number;
    contrast: number;
    envIntensity: number;
  }
> = {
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
 * Equirectangular studio gradient for the environment map: bright "ceiling",
 * theme mid-tone horizon, deep "floor", and a soft accent pool lower-right.
 * Gives broad liquid-chrome gradients that flat light panels cannot.
 */
function createStudioTexture(theme: Theme, palette: HeroPalette): CanvasTexture {
  const dark = theme === "dark";
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
    sky.addColorStop(0, palette.highlight);
    sky.addColorStop(0.42, palette.mid);
    sky.addColorStop(1, palette.deep);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Warm accent pool on the front-right/lower side (u≈0.34 faces the camera).
    const cx = canvas.width * 0.34;
    const cy = canvas.height * 0.66;
    const glow = ctx.createRadialGradient(cx, cy, 6, cx, cy, canvas.width * 0.4);
    glow.addColorStop(0, withAlpha(palette.accent, dark ? 0.95 : 0.8));
    glow.addColorStop(0.45, withAlpha(palette.accent, dark ? 0.5 : 0.4));
    glow.addColorStop(1, withAlpha(palette.accent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

type ChromeSceneProps = {
  theme: Theme;
  onReady?: () => void;
};

function ChromeScene({ theme, onReady }: ChromeSceneProps) {
  const rootRef = useRef<Group>(null);
  const materialRef = useRef<ComponentRef<typeof MeshDistortMaterial>>(null);
  const satelliteRef = useRef<Mesh>(null);
  const satelliteMaterialRef = useRef<MeshBasicMaterial>(null);
  const ringMaterialRef = useRef<MeshStandardMaterial>(null);

  const palette = useMemo(() => readHeroPalette(theme), [theme]);
  const lighting = LIGHTING[theme];
  const studioTexture = useMemo(
    () => createStudioTexture(theme, palette),
    [theme, palette],
  );
  useEffect(() => () => studioTexture.dispose(), [studioTexture]);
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

  // Theme switch: tween the chrome, satellite, and ring colors with GSAP.
  // <Environment> rebakes on its own because its children change per palette.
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
    <>
      {/* Procedural studio lighting: no network HDRs. Rebaked per theme. */}
      <Environment frames={1} resolution={256}>
        {/* wrap-around gradient sky/floor carrying the broad chrome body */}
        <mesh scale={60}>
          <sphereGeometry args={[1, 64, 48]} />
          <meshBasicMaterial
            map={studioTexture}
            side={BackSide}
            toneMapped={false}
          />
        </mesh>
        {/* broad warm accent pooled lower-right */}
        <Lightformer
          form="circle"
          intensity={lighting.accent}
          color={palette.accent}
          position={[4.5, -3.5, 5.5]}
          scale={8}
          target={[0, 0, 0]}
        />
        {/* bright key highlight upper-left */}
        <Lightformer
          form="rect"
          intensity={lighting.key}
          color={palette.highlight}
          position={[-4, 4.5, 5]}
          scale={[5, 3.5, 1]}
          target={[0, 0, 0]}
        />
        {/* rim light from behind for the silhouette */}
        <Lightformer
          form="ring"
          intensity={lighting.rim}
          color={palette.highlight}
          position={[0, 1.5, -7]}
          scale={11}
          target={[0, 0, 0]}
        />
        {/* dark band that gives the chrome its definition */}
        <Lightformer
          form="rect"
          intensity={lighting.contrast}
          color={palette.deep}
          position={[-4.5, -3.2, 5]}
          scale={[6, 2.4, 1]}
          target={[0, 0, 0]}
        />
      </Environment>

      <group ref={rootRef}>
        <mesh>
          <icosahedronGeometry args={[BLOB_RADIUS, BLOB_DETAIL]} />
          <MeshDistortMaterial
            ref={materialRef}
            color={initialColors.blob}
            metalness={1}
            roughness={0.12}
            clearcoat={0.7}
            clearcoatRoughness={0.12}
            envMapIntensity={lighting.envIntensity}
            distort={BASE_DISTORT}
            speed={1.1}
          />
        </mesh>

        {/* Orbital ring + accent satellite, echoing the static poster. */}
        <group rotation={[1.2, 0.12, -0.24]}>
          <mesh>
            <torusGeometry args={[ORBIT_RADIUS, 0.007, 8, 180]} />
            <meshStandardMaterial
              ref={ringMaterialRef}
              color={initialColors.ring}
              metalness={0.85}
              roughness={0.35}
              envMapIntensity={1}
              transparent
              opacity={0.55}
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
    </>
  );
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
 * Heavy, lazily imported hero scene (Three/R3F/Drei live only in this chunk).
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

  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ position: [0, 0, 7.5], fov: 35, near: 0.1, far: 40 }}
      gl={{ alpha: true, antialias: true, powerPreference: "high-performance" }}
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
      <ChromeScene theme={theme} onReady={onReady} />
    </Canvas>
  );
}
