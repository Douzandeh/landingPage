import { Color, ShaderMaterial, type Texture } from "three";

/**
 * 3D simplex noise (Ashima Arts / Stefan Gustavson, MIT) used to push the
 * blob's vertices in and out for the liquid-chrome morph.
 */
const NOISE_GLSL = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
    i.z + vec4(0.0, i1.z, i2.z, 1.0)) +
    i.y + vec4(0.0, i1.y, i2.y, 1.0)) +
    i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(
    dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;
  vec4 m = max(0.6 - vec4(
    dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(
    dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

const VERTEX_SHADER = /* glsl */ `
uniform float uTime;
uniform float uDistort;
uniform float uRadius;

varying vec3 vWorldNormal;
varying vec3 vWorldPos;

${NOISE_GLSL}

void main() {
  // Same displacement field as the former distort material.
  float updateTime = uTime / 50.0;
  float noise = snoise(vec3(position / 2.0 + updateTime * 5.0));
  vec3 transformed = vec3(position * (noise * pow(uDistort, 2.0) + uRadius));

  vec4 worldPos = modelMatrix * vec4(transformed, 1.0);
  vWorldPos = worldPos.xyz;
  vWorldNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`;

const FRAGMENT_SHADER = /* glsl */ `
uniform sampler2D uEnv;
uniform vec3 uTint;
uniform float uIntensity;

varying vec3 vWorldNormal;
varying vec3 vWorldPos;

const float PI = 3.141592653589793;

vec2 equirectUv(vec3 dir) {
  float u = atan(dir.z, dir.x) / (2.0 * PI) + 0.5;
  float v = asin(clamp(dir.y, -1.0, 1.0)) / PI + 0.5;
  return vec2(u, v);
}

void main() {
  vec3 N = normalize(vWorldNormal);
  vec3 V = normalize(cameraPosition - vWorldPos);
  vec3 R = reflect(-V, N);

  // Mirror lobe: a sharp reflection for the studio lights and a heavily
  // blurred one (mip bias) for the soft body of the liquid chrome. Sampling
  // the painted studio map directly avoids a runtime PMREM bake, which used
  // to block the main thread for hundreds of ms on a cold GPU cache.
  vec2 uv = equirectUv(R);
  vec3 sharp = texture2D(uEnv, uv, 0.9).rgb;
  vec3 soft = texture2D(uEnv, uv, 3.4).rgb;

  // Secondary lobe: normals bent up/right, like a clearcoat sheen.
  vec3 N2 = normalize(N + vec3(0.22, 0.3, 0.0));
  vec3 sheen = texture2D(uEnv, equirectUv(reflect(-V, N2)), 1.2).rgb;

  float ndv = clamp(dot(N, V), 0.0, 1.0);
  float fresnel = pow(1.0 - ndv, 4.0);

  vec3 color = mix(soft, sharp, 0.42) * uTint * uIntensity;
  color += sheen * (0.12 + 0.42 * fresnel);
  // Slight shading toward the silhouette so the blob keeps its volume.
  color *= 0.84 + 0.16 * ndv;

  gl_FragColor = vec4(color, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`;

type ChromeMaterialOptions = {
  /** Tint multiplied onto the reflected studio light. */
  color: string;
  /** Painted studio map (linear-filtered, mipmapped sRGB texture). */
  envMap: Texture;
  envMapIntensity: number;
  distort: number;
};

/**
 * Liquid-chrome material: a noise-displaced blob shaded by reflecting a
 * painted equirectangular studio map, with a second clearcoat-style lobe and
 * a Fresnel sheen. It is a plain ShaderMaterial, so linking its program is
 * cheap and it needs no PMREM environment bake at runtime.
 *
 * `color` is a mutable THREE.Color (also the `uTint` uniform) so the scene's
 * GSAP theme tween can keep animating `material.color.r/g/b`; `time` and
 * `distort` write through to their uniforms.
 */
export class ChromeMaterial extends ShaderMaterial {
  readonly tint: Color;
  private timeValue = 0;
  private distortValue: number;

  constructor(options: ChromeMaterialOptions) {
    const tint = new Color(options.color);
    super({
      uniforms: {
        uEnv: { value: options.envMap },
        uTint: { value: tint },
        uIntensity: { value: options.envMapIntensity },
        uTime: { value: 0 },
        uDistort: { value: options.distort },
        uRadius: { value: 1 },
      },
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
    });
    this.tint = tint;
    this.distortValue = options.distort;
  }

  /** Tint color tweened by GSAP on theme changes. */
  get color() {
    return this.tint;
  }

  /** Swap the studio map and its intensity (called on theme changes). */
  setEnvironment(envMap: Texture, intensity: number) {
    this.uniforms.uEnv.value = envMap;
    this.uniforms.uIntensity.value = intensity;
  }

  get time() {
    return this.timeValue;
  }

  set time(value: number) {
    this.timeValue = value;
    this.uniforms.uTime.value = value;
  }

  get distort() {
    return this.distortValue;
  }

  set distort(value: number) {
    this.distortValue = value;
    this.uniforms.uDistort.value = value;
  }
}
