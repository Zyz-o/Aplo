/**
 * Aplo Design Token Registry — TypeScript Single Source of Truth
 * Mirrors src/tokens/tokens.css on a strict 4px spatial grid.
 */

export const SPACE_SCALE = {
  0: 0,
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  10: 40,
  12: 48,
  14: 56,
  16: 64,
  20: 80,
  24: 96,
} as const;

export type SpaceStep = keyof typeof SPACE_SCALE;

export const RADIUS_SCALE = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 28,
  "4xl": 32,
} as const;

export type RadiusToken = keyof typeof RADIUS_SCALE;

/**
 * Vibe Design Tips #004 Concentric Radius Formula:
 *   r_inner = max(4px, R_outer - p_inset)
 * Snapped cleanly onto the 4px grid.
 */
export function computeConcentricRadius(outerRadiusPx: number, paddingPx: number): number {
  const raw = Math.max(RADIUS_SCALE.xs, outerRadiusPx - paddingPx);
  return Math.max(RADIUS_SCALE.xs, Math.round(raw / 4) * 4);
}

export const MOTION_TIMING = {
  pressMs: 160,
  fastMs: 180,
  baseMs: 260,
  slowMs: 360,
  hoverWarmDelayMs: 350,
  hoverGroupTimeoutMs: 300,
  hoverLeaveGraceMs: 180,
} as const;

/**
 * Vibe Design Tips #005 Drag Ripple Formula:
 *   offset(distance) = 10px * (0.7 ^ (distance - 1))
 */
export function computeDragRipplePx(distanceFromTarget: number): number {
  if (distanceFromTarget <= 0) return 0;
  return Number((10 * Math.pow(0.7, distanceFromTarget - 1)).toFixed(2));
}
