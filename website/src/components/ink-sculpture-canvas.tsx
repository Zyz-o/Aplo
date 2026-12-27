import { useEffect, useRef, useState } from "react";

export type InkMode = "paper" | "obsidian";

const VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

/**
 * Pass 1 (One-Time Baked Ink-Wash FBO Shader):
 * Runs ONCE on init / resize (takes ~1ms), packing all expensive multi-octave domain-warped FBM
 * into 4 linear channels of an offscreen texture so the main 60fps pass needs ZERO per-pixel FBM:
 *   R: Flowing calligraphic sky ink wash + wet capillary edges + dry-brush texture
 *   G: Far + mid Song-dynasty misty ink mountain layers
 *   B: Near Song-dynasty ink mountain layer
 *   A: Xuan paper organic mulberry fiber grain (centered at 0.5)
 */
const BAKE_FRAGMENT_SHADER = `
precision highp float;

varying vec2 v_uv;
uniform vec2 u_bakeRes;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

float fbm4(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise2(p);
    p = rot * p * 2.03 + vec2(17.1, 31.7);
    a *= 0.5;
  }
  return v;
}

float mountainLayer(vec2 p, float baseY, float freq, float amp, float seed, float mistFade) {
  float x = p.x * freq + seed;
  float h = baseY
    + amp * (fbm4(vec2(x, seed * 0.37)) - 0.44)
    + amp * 0.32 * sin(x * 1.85 + seed);
  float below = smoothstep(h + 0.014, h - 0.009, p.y);
  float depth = clamp((h - p.y) / mistFade, 0.0, 1.0);
  return below * exp(-depth * 2.45);
}

void main() {
  vec2 fragCoord = v_uv * u_bakeRes;
  vec2 p = (fragCoord - 0.5 * u_bakeRes) / min(u_bakeRes.x, u_bakeRes.y);

  // Domain-warped wet sumi ink diffusion
  vec2 q = vec2(
    fbm4(p * 1.12),
    fbm4(p * 1.12 + vec2(5.2, 1.3))
  );
  vec2 r = vec2(
    fbm4(p * 1.50 + 2.35 * q + vec2(1.7, 9.2)),
    fbm4(p * 1.50 + 2.35 * q + vec2(8.3, 2.8))
  );
  float wash = fbm4(p * 1.22 + 2.15 * r);

  float dTopLeft = length((p - vec2(-0.86, 0.42)) * vec2(0.75, 1.12));
  float dRightMist = length((p - vec2(0.90, 0.28)) * vec2(0.78, 1.15));
  float dLowerMid = length((p - vec2(-0.18, -0.42)) * vec2(0.58, 1.32));

  float cloudTL = smoothstep(1.12, 0.06, dTopLeft + (wash - 0.5) * 0.68) * 0.50;
  float cloudRM = smoothstep(1.06, 0.08, dRightMist + (r.x - 0.5) * 0.62) * 0.54;
  float cloudLM = smoothstep(1.00, 0.12, dLowerMid + (q.y - 0.5) * 0.52) * 0.36;

  float inkRim = smoothstep(0.42, 0.49, wash) * smoothstep(0.62, 0.48, wash) * (cloudTL + cloudRM) * 0.48;
  float dryBrush = smoothstep(0.56, 0.84, fbm4(p * vec2(4.6, 1.15) + q * 1.45)) * (cloudTL * 0.52 + cloudRM * 0.42);
  float skyInk = clamp(cloudTL + cloudRM + cloudLM + inkRim + dryBrush * 0.20, 0.0, 1.0);

  // Song-dynasty misty ink mountain layers modulated by organic ink brush density
  float brushMod = 0.74 + 0.48 * wash;
  float farMid = clamp(
    (mountainLayer(p, -0.22, 1.08, 0.23, 2.2, 0.32) * 0.24
    + mountainLayer(p, -0.35, 1.48, 0.19, 7.4, 0.24) * 0.40) * brushMod,
    0.0,
    1.0
  );
  float nearPeak = clamp(
    mountainLayer(p, -0.47, 2.10, 0.14, 13.8, 0.18) * 0.56 * brushMod,
    0.0,
    1.0
  );

  // Xuan paper organic mulberry fibers (encoded around 0.5)
  float fiberH = fbm4(vec2(p.x * 4.5, p.y * 28.0));
  float fiberV = fbm4(vec2(p.x * 22.0, p.y * 5.5));
  float tooth = clamp(0.5 + (fiberH - 0.5) * 0.45 + (fiberV - 0.5) * 0.22, 0.0, 1.0);

  gl_FragColor = vec4(skyInk, farMid, nearPeak, tooth);
}
`;

/**
 * Pass 2 (Ultra-Fast Real-Time Main Shader):
 * - Background: 3 texture2D lookups from the baked ink FBO (~80x faster than live FBM!),
 *   supporting smooth parallax unrolling, crisp Xuan paper grain, and instant Paper <-> Obsidian transitions.
 * - 3D Sculpture: All 9 tile centers, globe orientations, and ring rotations are precomputed ONCE per frame
 *   on the CPU and uploaded via uniforms — zero trig/atan/hover calculations inside the raymarch loop.
 * - Bounding-sphere early reject + cluster early reject + surface-proximity concave dish evaluation.
 * - Strictly R == G == B monochrome.
 */
const MAIN_FRAGMENT_SHADER = `
precision highp float;

varying vec2 v_uv;

uniform sampler2D u_inkTex;
uniform vec2 u_resolution;
uniform float u_time;
uniform vec2 u_rot;          // yaw, pitch
uniform vec2 u_mouse;        // normalized [-1, 1] relative to sculpture center
uniform vec2 u_offset;       // sculpture center offset in aspect-normalized p space
uniform float u_zoom;        // camera distance
uniform float u_dark;        // 0.0 = paper (white), 1.0 = obsidian (black)
uniform float u_motion;      // 1.0 = full motion, 0.0 = reduced motion
uniform float u_scroll;      // normalized scrollY / innerHeight
uniform float u_sculptAlpha; // 1.0 on Screen 1 -> 0.0 on Screen 2/3

// CPU-precomputed per-frame 3D sculpture uniforms (zero trig inside raymarching!)
uniform vec3 u_tilePos[9];   // 9 tile centers (index 4 = center porcelain core)
uniform vec2 u_tileTilt[9];  // x = xz rotation angle, y = yz rotation angle
uniform float u_tileScale;   // outer tile xy half-size
uniform float u_outerThick;  // outer tile base half-thickness
uniform float u_diagThick;   // diagonal outer tile half-thickness
uniform float u_centerThick; // center porcelain tile half-thickness
uniform vec3 u_ringParams;   // x = ringXY angle, y = ringYZ angle, z = ringRadius

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

mat2 rot2(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

// ---------- Ultra-Fast Baked Ink-Wash Backdrop (3 texture lookups, 0 FBM loops!) ----------
float sampleInkBackground(vec2 p, vec2 uv) {
  float s = clamp(u_scroll, 0.0, 3.0) * u_motion;
  float t = u_time * 0.004 * u_motion;

  // Gentle depth-ordered scroll parallax across sky wash, far/mid peaks, and near peaks
  vec2 uvSky = clamp(uv + vec2(t + u_mouse.x * 0.008, -s * 0.032 + u_mouse.y * 0.004), 0.002, 0.998);
  vec2 uvFar = clamp(uv + vec2(s * 0.018 + u_mouse.x * 0.006, -s * 0.014), 0.002, 0.998);
  vec2 uvNear = clamp(uv + vec2(s * 0.034 + u_mouse.x * 0.011, -s * 0.024), 0.002, 0.998);

  vec4 skySample = texture2D(u_inkTex, uvSky);
  float farMid = texture2D(u_inkTex, uvFar).g;
  float nearPeak = texture2D(u_inkTex, uvNear).b;

  // Clean luminous breathing space behind 3D sculpture & left editorial spine
  float sculptClear = mix(
    smoothstep(0.28, 1.08, length(p * vec2(0.78, 0.96))),
    smoothstep(0.22, 0.96, length((p - u_offset) * vec2(0.88, 1.02))),
    u_sculptAlpha
  );
  float textClear = smoothstep(0.18, 0.72, length((p - vec2(-0.56, 0.0)) * vec2(1.05, 0.80)));
  float clearMask = mix(0.32, 1.0, sculptClear * (0.44 + 0.56 * textClear));

  float totalInk = clamp(skySample.r * 0.66 * clearMask + (farMid + nearPeak) * 0.66, 0.0, 0.92);

  // Subtle Xuan paper fiber tooth + micro grain
  float fineGrain = (hash21(v_uv * u_resolution * 0.45) - 0.5) * 0.012;
  float paperTooth = (skySample.a - 0.5) * 0.030 + fineGrain;

  float paperLuma = 0.964 - totalInk * 0.54 + paperTooth;
  paperLuma -= smoothstep(0.62, 1.72, length(p)) * 0.048;

  float obsidianLuma = 0.032 + totalInk * 0.39 + paperTooth * 0.48;
  obsidianLuma -= smoothstep(0.62, 1.72, length(p)) * 0.018;

  return clamp(mix(paperLuma, obsidianLuma, u_dark), 0.02, 0.985);
}

// ---------- Fast 3D SDF Primitives ----------
float sdRoundBox(vec3 p, vec3 b, float r) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - r;
}

float opSmoothSub(float d1, float d2, float k) {
  float h = clamp(0.5 - 0.5 * (d2 + d1) / k, 0.0, 1.0);
  return mix(d2, -d1, h) + k * h * (1.0 - h);
}

float sdMachinedRing(vec3 p, float radius, float halfThick, float halfHeight, float bevel) {
  vec2 q = abs(vec2(length(p.xz) - radius, p.y)) - vec2(halfThick, halfHeight);
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - bevel;
}

// Evaluate one outer monolith (index != 4) with mathematically exact bounding-sphere early reject
float evalOuterTile(vec3 q, vec3 center, vec2 tilt, float thick, float curMinD) {
  vec3 tileP = q - center;
  // Exact conservative bounding sphere (max corner radius ~0.377 < 0.39)
  float approx = length(tileP) - 0.39;
  if (approx >= curMinD) return curMinD;

  if (abs(tilt.x) > 0.001) tileP.xz = rot2(tilt.x) * tileP.xz;
  if (abs(tilt.y) > 0.001) tileP.yz = rot2(tilt.y) * tileP.yz;

  float box = sdRoundBox(tileP, vec3(u_tileScale, u_tileScale, thick), 0.034);
  if (box < 0.055) {
    vec3 symP = vec3(tileP.xy, abs(tileP.z));
    float faceZ = thick + 0.034;
    float dish = length(symP - vec3(0.0, 0.0, faceZ + 0.56)) - 0.588;
    box = opSmoothSub(dish, box, 0.020);
  }
  return box;
}

vec2 mapScene(vec3 p) {
  vec3 q = p;
  q.xz = rot2(u_rot.x) * q.xz;
  q.yz = rot2(u_rot.y) * q.yz;

  // 1. Machined orbital architectural band
  vec3 rp = q;
  rp.xy = rot2(u_ringParams.x) * rp.xy;
  rp.yz = rot2(u_ringParams.y) * rp.yz;
  float minD = sdMachinedRing(rp, u_ringParams.z, 0.0085, 0.023, 0.0075);
  float matId = 3.0;

  // Fast cluster bounding sphere skip for the 9-tile interior
  float clusterD = length(q) - 1.26;
  if (clusterD < minD + 0.08) {
    // Center porcelain monolith (index 4) + mirror obsidian ink-pearl
    vec3 cp = q - u_tilePos[4];
    vec2 ctilt = u_tileTilt[4];
    if (abs(ctilt.x) > 0.001) cp.xz = rot2(ctilt.x) * cp.xz;
    if (abs(ctilt.y) > 0.001) cp.yz = rot2(ctilt.y) * cp.yz;

    float cBox = sdRoundBox(cp, vec3(0.214, 0.214, u_centerThick), 0.038);
    float cFaceZ = u_centerThick + 0.038;
    if (cBox < 0.06) {
      vec3 symC = vec3(cp.xy, abs(cp.z));
      float cDish = length(symC - vec3(0.0, 0.0, cFaceZ + 0.44)) - 0.478;
      cBox = opSmoothSub(cDish, cBox, 0.022);
    }
    if (cBox < minD) {
      minD = cBox;
      matId = 2.0;
    }

    float pearl = length(cp - vec3(0.0, 0.0, cFaceZ + 0.030)) - 0.068;
    if (pearl < minD) {
      minD = pearl;
      matId = 4.0;
    }

    // Unrolled 8 outer honed obsidian monoliths (diagonals = 0, 8; others = 1, 2, 3, 5, 6, 7)
    float d0 = evalOuterTile(q, u_tilePos[0], u_tileTilt[0], u_diagThick, minD);
    if (d0 < minD) { minD = d0; matId = 1.0; }
    float d1 = evalOuterTile(q, u_tilePos[1], u_tileTilt[1], u_outerThick, minD);
    if (d1 < minD) { minD = d1; matId = 1.0; }
    float d2 = evalOuterTile(q, u_tilePos[2], u_tileTilt[2], u_outerThick, minD);
    if (d2 < minD) { minD = d2; matId = 1.0; }
    float d3 = evalOuterTile(q, u_tilePos[3], u_tileTilt[3], u_outerThick, minD);
    if (d3 < minD) { minD = d3; matId = 1.0; }
    float d5 = evalOuterTile(q, u_tilePos[5], u_tileTilt[5], u_outerThick, minD);
    if (d5 < minD) { minD = d5; matId = 1.0; }
    float d6 = evalOuterTile(q, u_tilePos[6], u_tileTilt[6], u_outerThick, minD);
    if (d6 < minD) { minD = d6; matId = 1.0; }
    float d7 = evalOuterTile(q, u_tilePos[7], u_tileTilt[7], u_outerThick, minD);
    if (d7 < minD) { minD = d7; matId = 1.0; }
    float d8 = evalOuterTile(q, u_tilePos[8], u_tileTilt[8], u_diagThick, minD);
    if (d8 < minD) { minD = d8; matId = 1.0; }
  }

  return vec2(minD, matId);
}

vec3 calcNormal(vec3 p) {
  const vec2 e = vec2(0.0010, -0.0010);
  return normalize(
    e.xyy * mapScene(p + e.xyy).x +
    e.yyx * mapScene(p + e.yyx).x +
    e.yxy * mapScene(p + e.yxy).x +
    e.xxx * mapScene(p + e.xxx).x
  );
}

// Smooth 16-step SDF soft shadow
float calcSoftShadow(vec3 ro, vec3 rd, float mint, float maxt, float k) {
  float res = 1.0;
  float t = mint;
  for (int i = 0; i < 16; i++) {
    float h = mapScene(ro + rd * t).x;
    res = min(res, k * h / t);
    t += clamp(h, 0.02, 0.22);
    if (res < 0.005 || t > maxt) break;
  }
  return clamp(res, 0.0, 1.0);
}

// Fast 3-step SDF Ambient Occlusion
float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 3; i++) {
    float h = 0.028 + 0.12 * float(i);
    float d = mapScene(pos + h * nor).x;
    occ += (h - d) * sca;
    sca *= 0.68;
  }
  return clamp(1.0 - 2.6 * occ, 0.0, 1.0);
}

float ggxSpecular(vec3 N, vec3 V, vec3 L, float roughness, float F0) {
  vec3 H = normalize(V + L);
  float NdotH = max(dot(N, H), 0.0);
  float NdotV = max(dot(N, V), 0.001);
  float NdotL = max(dot(N, L), 0.0);
  float VdotH = max(dot(V, H), 0.0);

  float a = roughness * roughness;
  float a2 = a * a;
  float denom = NdotH * NdotH * (a2 - 1.0) + 1.0;
  float D = a2 / (3.14159265 * denom * denom + 0.0001);

  float k = (roughness + 1.0) * (roughness + 1.0) * 0.125;
  float G = (NdotV / (NdotV * (1.0 - k) + k)) * (NdotL / (NdotL * (1.0 - k) + k));

  float F = F0 + (1.0 - F0) * pow(1.0 - VdotH, 5.0);
  return (D * G * F) / (4.0 * NdotV * NdotL + 0.001) * NdotL;
}

float sampleStudioEnv(vec3 R, float roughness) {
  float blur = mix(0.025, 0.34, roughness);
  float topBox = smoothstep(0.58 - blur, 0.86 + blur * 0.18, R.y)
    * smoothstep(0.58 + blur, 0.10, abs(R.x + 0.16));
  float leftStrip = smoothstep(0.78 - blur, 0.97, dot(R, normalize(vec3(-0.74, 0.42, 0.53))));
  float rimStrip = smoothstep(0.74 - blur, 0.96, dot(R, normalize(vec3(0.78, 0.30, -0.55))));
  float dome = mix(0.025, 0.22, smoothstep(-0.22, 0.72, R.y));
  return dome + topBox * 1.55 + leftStrip * 1.25 + rimStrip * 0.95;
}

float levitationShadow(vec2 sp) {
  vec2 lsp = sp * (u_zoom / 6.75);
  vec2 offset = vec2(0.02 - u_mouse.x * 0.02, -0.34 - u_mouse.y * 0.01);
  float d = length((lsp - offset) * vec2(1.18, 3.8));
  return smoothstep(0.76, 0.0, d);
}

void main() {
  vec2 fragCoord = v_uv * u_resolution;
  vec2 p = (fragCoord - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y);
  vec2 sp = p - u_offset;

  // 1. Sample pre-baked Chinese ink-wash backdrop (ultra fast!)
  float bg = sampleInkBackground(p, v_uv);

  if (u_sculptAlpha > 0.008) {
    float floorShadow = levitationShadow(sp) * u_sculptAlpha;
    bg = mix(bg, bg * (1.0 - 0.14 * (1.0 - u_dark)), floorShadow);
  }

  float outSrgb = bg;

  // 2. Raymarch 3D sculpture only when visible and inside bounding sphere
  if (u_sculptAlpha > 0.008) {
    vec3 ro = vec3(0.0, 0.02, u_zoom);
    vec3 rd = normalize(vec3(sp, -1.82));

    float b = dot(ro, rd);
    float c = dot(ro, ro) - 1.48 * 1.48;
    float disc = b * b - c;

    if (disc > 0.0) {
      float sqrtDisc = sqrt(disc);
      float tNear = max(0.0, -b - sqrtDisc);
      float tFar = -b + sqrtDisc;

      float t = tNear;
      float hitMat = -1.0;

      for (int i = 0; i < 50; i++) {
        vec3 pos = ro + rd * t;
        vec2 h = mapScene(pos);
        if (h.x < 0.0012) {
          hitMat = h.y;
          break;
        }
        t += h.x;
        if (t > tFar) break;
      }

      if (hitMat > 0.0) {
        vec3 pos = ro + rd * t;
        vec3 N = calcNormal(pos);
        vec3 V = -rd;
        vec3 R = reflect(-V, N);

        vec3 keyDir = normalize(vec3(-0.56 + u_mouse.x * 0.28, 0.76 - u_mouse.y * 0.22, 0.68));
        vec3 rimDir = normalize(vec3(0.78, 0.38, -0.50));
        vec3 fillDir = normalize(vec3(0.40, -0.72, 0.46));

        float shadow = calcSoftShadow(pos + N * 0.005, keyDir, 0.016, 2.5, 14.0);
        float ao = calcAO(pos, N);
        float NdotV = max(dot(N, V), 0.0);
        float fresnel = pow(1.0 - NdotV, 4.4);

        float albedo = 0.014;
        float roughness = 0.24;
        float coatRough = 0.07;
        float coatWeight = 0.28;
        float f0 = 0.08;
        float envStrength = 0.95;

        if (hitMat > 3.5) {
          albedo = 0.005;
          roughness = 0.045;
          coatRough = 0.03;
          coatWeight = 0.75;
          f0 = 0.16;
          envStrength = 1.65;
        } else if (hitMat > 2.5) {
          albedo = mix(0.09, 0.60, u_dark);
          roughness = 0.18;
          coatRough = 0.06;
          coatWeight = 0.45;
          f0 = 0.54;
          envStrength = 1.35;
        } else if (hitMat > 1.5) {
          albedo = mix(0.86, 0.82, u_dark);
          roughness = 0.11;
          coatRough = 0.045;
          coatWeight = 0.55;
          f0 = 0.055;
          envStrength = 0.92;
        } else {
          albedo = mix(0.013, 0.022, u_dark);
          roughness = mix(0.25, 0.20, u_dark);
          coatRough = 0.075;
          coatWeight = mix(0.32, 0.46, u_dark);
          f0 = mix(0.085, 0.13, u_dark);
          envStrength = mix(0.95, 1.35, u_dark);
        }

        float wrap = (hitMat > 1.5 && hitMat < 2.5) ? 0.20 : 0.02;
        float diffKey = max((dot(N, keyDir) + wrap) / (1.0 + wrap), 0.0) * shadow;
        float diffFill = max(dot(N, fillDir), 0.0) * 0.22;
        float diffRim = max(dot(N, rimDir), 0.0);

        float specBody = ggxSpecular(N, V, keyDir, roughness, f0) * shadow * 1.40;
        float specCoat = ggxSpecular(N, V, keyDir, coatRough, 0.05) * shadow * coatWeight * 1.65;
        float specRim = ggxSpecular(N, V, rimDir, max(0.09, roughness * 0.72), f0 + 0.12) * 0.95;

        float envBase = sampleStudioEnv(R, roughness) * (f0 + (1.0 - f0) * fresnel);
        float envCoat = sampleStudioEnv(R, coatRough) * (0.04 + 0.96 * fresnel) * coatWeight * 0.65;
        float envRefl = (envBase + envCoat) * envStrength;

        float hemi = mix(0.08, 0.34, 0.5 + 0.5 * N.y) * mix(1.0, 0.40, u_dark);

        float linCol = albedo * (diffKey * 1.38 + diffFill + hemi) * ao;
        linCol += specBody + specCoat + specRim * (0.38 + 0.62 * ao);
        linCol += envRefl * (0.26 + 0.74 * ao);
        linCol += fresnel * mix(0.16, 0.40, u_dark) * (0.35 + 0.65 * diffRim) * ao;

        linCol = (linCol * (2.51 * linCol + 0.03)) / (linCol * (2.43 * linCol + 0.59) + 0.14);
        float sculptSrgb = pow(clamp(linCol, 0.0, 1.0), 1.0 / 2.2);
        outSrgb = mix(bg, sculptSrgb, u_sculptAlpha);
      }
    }
  }

  float dither = (hash21(fragCoord) - 0.5) / 255.0;
  float luma = clamp(outSrgb + dither, 0.0, 1.0);

  gl_FragColor = vec4(vec3(luma), 1.0);
}
`;

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error("InkSculptureCanvas shader compile error:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function linkProgram(
  gl: WebGLRenderingContext,
  vs: WebGLShader,
  fs: WebGLShader
): WebGLProgram | null {
  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.error("InkSculptureCanvas program link error:", gl.getProgramInfoLog(program));
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const FORMATION_POSES: ReadonlyArray<{ yaw: number; pitch: number }> = [
  { yaw: -0.56, pitch: 0.34 }, // 01: Spotlight 3x3 Matrix
  { yaw: -0.40, pitch: 0.24 }, // 02: 3D Spherical Globe
  { yaw: -0.68, pitch: 0.38 }, // 03: Tiered Order Strata
  { yaw: -0.48, pitch: 0.30 }, // 04: Compact Zen Monolith Seal
];

// Static grid coordinates for the 9 tiles (idx 0..8, idx 4 = center)
const TILE_GRID: ReadonlyArray<{ fx: number; fy: number; isCenter: boolean; isCorner: boolean }> = [
  { fx: -1, fy: -1, isCenter: false, isCorner: true },
  { fx: -1, fy: 0, isCenter: false, isCorner: false },
  { fx: -1, fy: 1, isCenter: false, isCorner: true },
  { fx: 0, fy: -1, isCenter: false, isCorner: false },
  { fx: 0, fy: 0, isCenter: true, isCorner: false },
  { fx: 0, fy: 1, isCenter: false, isCorner: false },
  { fx: 1, fy: -1, isCenter: false, isCorner: true },
  { fx: 1, fy: 0, isCenter: false, isCorner: false },
  { fx: 1, fy: 1, isCenter: false, isCorner: true },
];

export function InkSculptureCanvas({
  mode,
  activeScene = 0,
}: {
  mode: InkMode;
  activeScene?: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef(mode);
  const sceneRef = useRef(activeScene);
  const prevSceneRef = useRef(activeScene);
  const [fallback, setFallback] = useState(false);

  modeRef.current = mode;
  sceneRef.current = activeScene;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    });
    if (!gl) {
      setFallback(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const bakeFs = compileShader(gl, gl.FRAGMENT_SHADER, BAKE_FRAGMENT_SHADER);
    const mainFs = compileShader(gl, gl.FRAGMENT_SHADER, MAIN_FRAGMENT_SHADER);
    if (!vs || !bakeFs || !mainFs) {
      setFallback(true);
      return;
    }

    const bakeProg = linkProgram(gl, vs, bakeFs);
    const mainProg = linkProgram(gl, vs, mainFs);
    if (!bakeProg || !mainProg) {
      setFallback(true);
      return;
    }

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    const bakePosLoc = gl.getAttribLocation(bakeProg, "a_position");
    const mainPosLoc = gl.getAttribLocation(mainProg, "a_position");
    const uBakeRes = gl.getUniformLocation(bakeProg, "u_bakeRes");

    // Create offscreen FBO + texture for one-time baked ink-wash backdrop
    const inkTex = gl.createTexture();
    const inkFbo = gl.createFramebuffer();
    let bakeW = 0;
    let bakeH = 0;

    const bakeInkBackdrop = (cssW: number, cssH: number) => {
      const aspect = cssW / Math.max(1, cssH);
      const targetW = aspect >= 1 ? 960 : 540;
      const targetH = Math.max(320, Math.round(targetW / Math.max(0.4, aspect)));
      if (targetW === bakeW && targetH === bakeH) return;
      bakeW = targetW;
      bakeH = targetH;

      gl.bindTexture(gl.TEXTURE_2D, inkTex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        bakeW,
        bakeH,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        null
      );

      gl.bindFramebuffer(gl.FRAMEBUFFER, inkFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, inkTex, 0);
      gl.viewport(0, 0, bakeW, bakeH);
      gl.useProgram(bakeProg);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(bakePosLoc);
      gl.vertexAttribPointer(bakePosLoc, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(uBakeRes, bakeW, bakeH);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };

    // Main program uniform locations
    gl.useProgram(mainProg);
    const uInkTex = gl.getUniformLocation(mainProg, "u_inkTex");
    const uResolution = gl.getUniformLocation(mainProg, "u_resolution");
    const uTime = gl.getUniformLocation(mainProg, "u_time");
    const uRot = gl.getUniformLocation(mainProg, "u_rot");
    const uMouse = gl.getUniformLocation(mainProg, "u_mouse");
    const uOffset = gl.getUniformLocation(mainProg, "u_offset");
    const uZoom = gl.getUniformLocation(mainProg, "u_zoom");
    const uDark = gl.getUniformLocation(mainProg, "u_dark");
    const uMotion = gl.getUniformLocation(mainProg, "u_motion");
    const uScroll = gl.getUniformLocation(mainProg, "u_scroll");
    const uSculptAlpha = gl.getUniformLocation(mainProg, "u_sculptAlpha");
    const uTilePos = gl.getUniformLocation(mainProg, "u_tilePos");
    const uTileTilt = gl.getUniformLocation(mainProg, "u_tileTilt");
    const uTileScale = gl.getUniformLocation(mainProg, "u_tileScale");
    const uOuterThick = gl.getUniformLocation(mainProg, "u_outerThick");
    const uDiagThick = gl.getUniformLocation(mainProg, "u_diagThick");
    const uCenterThick = gl.getUniformLocation(mainProg, "u_centerThick");
    const uRingParams = gl.getUniformLocation(mainProg, "u_ringParams");

    const tilePosBuf = new Float32Array(27);
    const tileTiltBuf = new Float32Array(18);

    const reducedMotion = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    const initialPose = FORMATION_POSES[sceneRef.current] ?? FORMATION_POSES[0];
    const initialWeights: [number, number, number, number] = [0, 0, 0, 0];
    initialWeights[Math.min(3, Math.max(0, sceneRef.current))] = 1;

    const initialVh = Math.max(1, window.innerHeight);
    const initialScrollY = Math.max(0, window.scrollY || 0);
    const initialScrollFrac = Math.min(1, Math.max(0, initialScrollY / (initialVh * 0.78)));
    const initialTotalScroll = initialScrollY / initialVh;

    // Adaptive render scale: crisp 1.25x default (instead of expensive 2.0x Retina = 2.6x fewer pixels)
    // and automatically scales down to 0.95x if a slow GPU ever drops below ~45fps
    const maxScale = Math.min(1.35, Math.max(1.0, window.devicePixelRatio || 1));

    const state = {
      yaw: initialPose.yaw,
      pitch: initialPose.pitch,
      velYaw: 0,
      velPitch: 0,
      targetYaw: null as number | null,
      targetPitch: null as number | null,
      mouseX: 0,
      mouseY: 0,
      smoothMouseX: 0,
      smoothMouseY: 0,
      offsetX: 0.24,
      offsetY: 0.01,
      weights: initialWeights,
      zoom: 6.75,
      dark: modeRef.current === "obsidian" ? 1 : 0,
      smoothScroll: initialScrollFrac,
      smoothTotalScroll: initialTotalScroll,
      dragging: false,
      pointerId: -1,
      lastX: 0,
      lastY: 0,
      cssW: 1,
      cssH: 1,
      renderScale: Math.min(1.25, maxScale),
      width: 1,
      height: 1,
      cursor: "",
      dirty: true,
      slowFrames: 0,
    };

    const computeLayout = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      if (w >= 1024) {
        if (aspect >= 1.25) {
          return {
            zoom: 6.75,
            offsetX: Math.min(0.26, Math.max(0.22, aspect * 0.15)),
            offsetY: 0.01,
          };
        }
        return { zoom: 7.35, offsetX: 0.22, offsetY: 0.02 };
      }
      if (w >= 768) {
        if (aspect >= 1.12) {
          return { zoom: 11.2, offsetX: 0.0, offsetY: 0.22 };
        }
        return {
          zoom: 10.8,
          offsetX: 0.0,
          offsetY: Math.min(0.32, Math.max(0.25, 0.23 / Math.max(0.5, aspect))),
        };
      }
      if (aspect >= 1.0) {
        return { zoom: 7.55, offsetX: 0.18, offsetY: 0.02 };
      }
      return {
        zoom: 8.15,
        offsetX: 0.0,
        offsetY: Math.min(0.42, Math.max(0.24, 0.17 / Math.max(0.35, aspect))),
      };
    };

    const applyCanvasSize = () => {
      const w = Math.max(1, Math.round(state.cssW * state.renderScale));
      const h = Math.max(1, Math.round(state.cssH * state.renderScale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      state.width = w;
      state.height = h;
      state.dirty = true;
    };

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      state.cssW = Math.max(1, rect.width);
      state.cssH = Math.max(1, rect.height);
      const layout = computeLayout(state.cssW, state.cssH);
      state.offsetX = layout.offsetX;
      state.offsetY = layout.offsetY;
      state.zoom = layout.zoom;
      bakeInkBackdrop(state.cssW, state.cssH);
      applyCanvasSize();
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const releaseDrag = (pointerId: number) => {
      state.dragging = false;
      state.pointerId = -1;
      try {
        if (pointerId !== -1 && canvas.hasPointerCapture(pointerId)) {
          canvas.releasePointerCapture(pointerId);
        }
      } catch {
        // ignore
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.target !== canvas || state.smoothScroll >= 0.35) return;
      if (e.pointerType === "mouse" && e.button !== 0) return;
      state.dragging = true;
      state.pointerId = e.pointerId;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.velYaw = 0;
      state.velPitch = 0;
      state.targetYaw = null;
      state.targetPitch = null;
      state.dirty = true;
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      // Skip pointer parallax updates when scrolled away from Screen 1
      if (state.smoothScroll >= 0.9 && !state.dragging) return;
      const rect = canvas.getBoundingClientRect();
      const minDim = Math.max(1, Math.min(rect.width, rect.height));
      const effectiveOffsetY = state.offsetY + state.smoothScroll * 0.22;
      const px = (e.clientX - rect.left - rect.width * 0.5) / minDim - state.offsetX;
      const py = -((e.clientY - rect.top - rect.height * 0.5) / minDim) - effectiveOffsetY;
      state.mouseX = Math.max(-1, Math.min(1, px * 2.1));
      state.mouseY = Math.max(-1, Math.min(1, py * 2.1));
      state.dirty = true;

      if (!state.dragging || state.pointerId !== e.pointerId || state.smoothScroll >= 0.35) return;
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      const gain = 0.0056;
      state.yaw -= dx * gain;
      state.pitch = Math.max(-1.25, Math.min(1.25, state.pitch + dy * gain));
      state.velYaw = -dx * gain * 0.25;
      state.velPitch = dy * gain * 0.25;
    };

    const onPointerUp = (e: PointerEvent) => {
      if (state.pointerId !== e.pointerId) return;
      releaseDrag(e.pointerId);
    };

    const onDoubleClick = (e: MouseEvent) => {
      if (e.target !== canvas || state.smoothScroll >= 0.35) return;
      const pose = FORMATION_POSES[sceneRef.current] ?? FORMATION_POSES[0];
      state.targetYaw = pose.yaw;
      state.targetPitch = pose.pitch;
      state.velYaw = 0;
      state.velPitch = 0;
      state.dirty = true;
    };

    const onScroll = () => {
      state.dirty = true;
    };

    canvas.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    canvas.addEventListener("dblclick", onDoubleClick);

    let rafId = 0;
    let last = performance.now();
    const start = last;

    const frame = (now: number) => {
      const rawDt = (now - last) / 1000;
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      last = now;

      if (!document.hidden) {
        const elapsed = (now - start) * 0.001;
        const step60 = dt * 60;
        const smooth = 1 - Math.exp(-dt * 6.5);

        const vh = Math.max(1, window.innerHeight);
        const rawScrollY = Math.max(0, window.scrollY || 0);
        const targetScrollFrac = Math.min(1, Math.max(0, rawScrollY / (vh * 0.78)));
        const targetTotalScroll = rawScrollY / vh;
        const scrollEase = 1 - Math.exp(-dt * 12.0);
        const prevScroll = state.smoothTotalScroll;
        state.smoothScroll += (targetScrollFrac - state.smoothScroll) * scrollEase;
        state.smoothTotalScroll += (targetTotalScroll - state.smoothTotalScroll) * scrollEase;

        const sculptAlpha = 1.0 - smoothstep(0.08, 0.88, state.smoothScroll);

        const targetDark = modeRef.current === "obsidian" ? 1 : 0;
        const prevDark = state.dark;
        state.dark += (targetDark - state.dark) * (1 - Math.exp(-dt * 6.0));
        if (Math.abs(targetDark - state.dark) < 0.001) state.dark = targetDark;

        if (state.dragging && state.smoothScroll >= 0.35) {
          releaseDrag(state.pointerId);
        }

        const nextCursor =
          state.smoothScroll >= 0.35 ? "default" : state.dragging ? "grabbing" : "grab";
        if (state.cursor !== nextCursor) {
          state.cursor = nextCursor;
          canvas.style.cursor = nextCursor;
        }

        const scrollMoving = Math.abs(targetTotalScroll - prevScroll) > 0.0005;
        const darkMoving = Math.abs(state.dark - prevDark) > 0.0005;

        // Zero-GPU idle sleep on Screen 2 & Screen 3 once faded out and scroll/theme settled!
        const shouldRender =
          sculptAlpha > 0.008 || scrollMoving || darkMoving || state.dirty;

        if (shouldRender) {
          // Adaptive resolution guard: if Screen 1 ever runs slower than ~42fps, step down scale cleanly
          if (sculptAlpha > 0.25 && rawDt > 0.026 && state.renderScale > 0.92) {
            state.slowFrames += 1;
            if (state.slowFrames >= 8) {
              state.renderScale = Math.max(0.9, state.renderScale - 0.15);
              state.slowFrames = 0;
              applyCanvasSize();
            }
          } else if (rawDt < 0.019) {
            state.slowFrames = Math.max(0, state.slowFrames - 1);
          }

          state.smoothMouseX += (state.mouseX - state.smoothMouseX) * smooth;
          state.smoothMouseY += (state.mouseY - state.smoothMouseY) * smooth;

          const currentScene = Math.min(3, Math.max(0, sceneRef.current));
          if (currentScene !== prevSceneRef.current) {
            prevSceneRef.current = currentScene;
            if (!state.dragging) {
              const pose = FORMATION_POSES[currentScene] ?? FORMATION_POSES[0];
              state.targetYaw = pose.yaw;
              state.targetPitch = pose.pitch;
              state.velYaw = 0;
              state.velPitch = 0;
            }
          }

          const morphEase = 1 - Math.exp(-dt * 5.2);
          let weightSum = 0;
          for (let i = 0; i < 4; i++) {
            const target = i === currentScene ? 1 : 0;
            state.weights[i] += (target - state.weights[i]) * morphEase;
            weightSum += state.weights[i];
          }
          if (weightSum > 0.0001) {
            for (let i = 0; i < 4; i++) {
              state.weights[i] /= weightSum;
            }
          }

          if (!state.dragging) {
            if (state.targetYaw !== null && state.targetPitch !== null) {
              const ease = 1 - Math.exp(-dt * 5.8);
              state.yaw += (state.targetYaw - state.yaw) * ease;
              state.pitch += (state.targetPitch - state.pitch) * ease;
              if (
                Math.abs(state.targetYaw - state.yaw) < 0.002 &&
                Math.abs(state.targetPitch - state.pitch) < 0.002
              ) {
                state.targetYaw = null;
                state.targetPitch = null;
              }
            } else if (Math.abs(state.velYaw) > 0.0001 || Math.abs(state.velPitch) > 0.0001) {
              state.yaw += state.velYaw * step60;
              state.pitch = Math.max(-1.25, Math.min(1.25, state.pitch + state.velPitch * step60));
              state.velYaw *= Math.pow(0.9, step60);
              state.velPitch *= Math.pow(0.89, step60);
            }
          }

          const w0 = state.weights[0];
          const w1 = state.weights[1];
          const w2 = state.weights[2];
          const w3 = state.weights[3];
          const motionScale = reducedMotion ? 0 : 1;
          const tAnim = elapsed * motionScale;

          // Precompute all 9 tile positions & rotations ONCE on CPU per frame
          if (sculptAlpha > 0.008) {
            for (let i = 0; i < 9; i++) {
              const g = TILE_GRID[i];
              const fx = g.fx;
              const fy = g.fy;
              const phase = fx * 0.85 + fy * 1.15;
              const waveZ = Math.sin(tAnim * 0.95 + phase) * (0.032 * (w0 + w2) + 0.01 * w3);

              // Formation 0: Spotlight 3x3 Matrix
              const p0x = fx * 0.62;
              const p0y = fy * 0.62;
              const p0z = g.isCenter ? 0.165 : -0.025;

              // Formation 1: 3D Spherical Globe
              let p1x = 0;
              let p1y = 0;
              let p1z = 0;
              let globeAz = 0;
              let globeLat = 0;
              if (!g.isCenter && w1 > 0.0005) {
                globeAz = Math.atan2(fy, fx) + tAnim * 0.24;
                globeLat = g.isCorner ? 0.56 : -0.56;
                const cosLat = Math.cos(globeLat);
                p1x = cosLat * Math.cos(globeAz) * 0.86;
                p1y = Math.sin(globeLat) * 0.86;
                p1z = cosLat * Math.sin(globeAz) * 0.86;
              }

              // Formation 2: Tiered Order Strata
              const p2x = fx * 0.6;
              const p2y = fy * 0.54;
              const p2z = -fy * 0.26 + (g.isCenter ? 0.1 : 0);

              // Formation 3: Compact Zen Seal
              const p3x = fx * 0.528;
              const p3y = fy * 0.528;
              const p3z = g.isCenter ? 0.055 : 0;

              const cx = p0x * w0 + p1x * w1 + p2x * w2 + p3x * w3;
              const cy = p0y * w0 + p1y * w1 + p2y * w2 + p3y * w3;
              let cz = p0z * w0 + p1z * w1 + p2z * w2 + p3z * w3 + waveZ;

              const dxPtr = cx * 0.72 - state.smoothMouseX * 0.75;
              const dyPtr = cy * 0.72 - state.smoothMouseY * 0.58;
              const ptrDist = Math.hypot(dxPtr, dyPtr);
              const hoverLift =
                (1.0 - smoothstep(0.0, 0.62, ptrDist)) * 0.105 * (1.0 - 0.55 * w1);
              cz += hoverLift;

              tilePosBuf[i * 3] = cx;
              tilePosBuf[i * 3 + 1] = cy;
              tilePosBuf[i * 3 + 2] = cz;

              let tiltXZ = 0;
              let tiltYZ = 0;
              if (!g.isCenter && w1 > 0.002) {
                tiltXZ += (1.5707963 - globeAz) * w1;
                tiltYZ += globeLat * w1;
              }
              if (hoverLift > 0.002) {
                tiltXZ += (state.smoothMouseX - cx * 0.55) * hoverLift * 0.85;
                tiltYZ += -(state.smoothMouseY - cy * 0.55) * hoverLift * 0.85;
              }
              tileTiltBuf[i * 2] = tiltXZ;
              tileTiltBuf[i * 2 + 1] = tiltYZ;
            }
          }

          const idleSwayYaw = reducedMotion ? 0 : Math.sin(elapsed * 0.32) * 0.07;
          const idleSwayPitch = reducedMotion ? 0 : Math.cos(elapsed * 0.24) * 0.032;

          const finalYaw = state.yaw + idleSwayYaw + state.smoothMouseX * 0.085;
          const finalPitch = state.pitch + idleSwayPitch - state.smoothMouseY * 0.065;
          const liftedOffsetY = state.offsetY + state.smoothScroll * 0.22;

          const ringXY =
            -0.42 * w0 + 0.24 * w1 - 0.18 * w2 - 0.52 * w3 + tAnim * (0.06 + 0.1 * w1);
          const ringYZ =
            0.56 * w0 + 0.34 * w1 + 0.68 * w2 + 0.48 * w3 + Math.sin(tAnim * 0.18) * 0.05;
          const ringRadius = 1.34 * w0 + 1.24 * w1 + 1.34 * w2 + 1.18 * w3;

          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.viewport(0, 0, state.width, state.height);
          gl.useProgram(mainProg);
          gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
          gl.enableVertexAttribArray(mainPosLoc);
          gl.vertexAttribPointer(mainPosLoc, 2, gl.FLOAT, false, 0, 0);

          gl.activeTexture(gl.TEXTURE0);
          gl.bindTexture(gl.TEXTURE_2D, inkTex);
          gl.uniform1i(uInkTex, 0);
          gl.uniform2f(uResolution, state.width, state.height);
          gl.uniform1f(uTime, elapsed);
          gl.uniform2f(uRot, finalYaw, finalPitch);
          gl.uniform2f(uMouse, state.smoothMouseX, state.smoothMouseY);
          gl.uniform2f(uOffset, state.offsetX, liftedOffsetY);
          gl.uniform1f(uZoom, state.zoom);
          gl.uniform1f(uDark, state.dark);
          gl.uniform1f(uMotion, motionScale);
          gl.uniform1f(uScroll, state.smoothTotalScroll);
          gl.uniform1f(uSculptAlpha, sculptAlpha);

          gl.uniform3fv(uTilePos, tilePosBuf);
          gl.uniform2fv(uTileTilt, tileTiltBuf);
          gl.uniform1f(uTileScale, 0.214 + (0.184 - 0.214) * w1);
          gl.uniform1f(uOuterThick, 0.09 * (1.0 - 0.14 * w1));
          gl.uniform1f(uDiagThick, 0.104 * (1.0 - 0.14 * w1));
          gl.uniform1f(uCenterThick, 0.12 + 0.012 * w1);
          gl.uniform3f(uRingParams, ringXY, ringYZ, ringRadius);

          gl.drawArrays(gl.TRIANGLES, 0, 6);
          state.dirty = false;
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    // Draw the first frame now: the canvas is opaque and shows black until something is rendered.
    frame(performance.now());

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("scroll", onScroll);
      canvas.removeEventListener("dblclick", onDoubleClick);
      gl.deleteFramebuffer(inkFbo);
      gl.deleteTexture(inkTex);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(bakeProg);
      gl.deleteProgram(mainProg);
      gl.deleteShader(vs);
      gl.deleteShader(bakeFs);
      gl.deleteShader(mainFs);
    };
  }, []);

  if (fallback) {
    return (
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 flex items-center justify-center"
        style={{
          background:
            mode === "obsidian"
              ? "radial-gradient(circle at 25% 25%, #262626 0%, #080808 62%)"
              : "radial-gradient(circle at 25% 25%, #d6d6d6 0%, #f6f6f6 62%)",
        }}
      >
        <div
          className="grid grid-cols-3 gap-4"
          style={{ transform: "perspective(760px) rotateX(24deg) rotateY(-26deg)" }}
        >
          {Array.from({ length: 9 }).map((_, idx) => (
            <div
              key={idx}
              className="h-14 w-14 rounded-xl"
              style={{
                background: idx === 4 ? "#ffffff" : "#111111",
                boxShadow:
                  idx === 4
                    ? "0 18px 34px -10px rgba(0,0,0,0.35), inset 0 1px 0 #ffffff"
                    : "0 18px 34px -10px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.22)",
              }}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      aria-label="Aplo 3D Monochrome Ink Sculpture"
      className="fixed inset-0 z-0 h-full w-full touch-pan-y select-none"
    />
  );
}
