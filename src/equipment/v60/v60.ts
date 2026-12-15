/**
 * Hario V60-02 Cone Geometry & Physical Constants
 */
export const V60_GEOMETRY = {
  /** Cone half-angle in degrees (V60 has a 60-degree cone -> 30 deg half-angle) */
  halfAngleDeg: 30,
  /** Maximum internal cone height in mm */
  maxHeightMm: 95,
  /** Top rim inner radius in mm */
  topRadiusMm: 57,
  /** Bottom orifice radius in mm */
  bottomRadiusMm: 10,
  /** Ambient room temperature in Celsius */
  ambientTempC: 23,
  /** Dry grounds water retention factor (approx 2.0g water per 1g coffee) */
  retentionRatio: 2.0,
  /** Radial radius threshold beyond which water hits filter paper wall (bypass) */
  bypassRadiusThreshold: 0.78,
  /** Base paper filter hydraulic resistance */
  filterResistance: 0.85,
  /** Grid resolution for bed cellular simulation (depth layers x lateral columns) */
  gridRows: 6,
  gridCols: 12,
} as const;

/**
 * Compute frustum volume (ml ~= g) from bottom up to height h (mm)
 */
export function coneVolumeAtHeightMm(heightMm: number): number {
  const h = Math.max(0, Math.min(heightMm, V60_GEOMETRY.maxHeightMm));
  const r0 = V60_GEOMETRY.bottomRadiusMm;
  const tanTheta = Math.tan((V60_GEOMETRY.halfAngleDeg * Math.PI) / 180);
  const r1 = r0 + h * tanTheta;
  // Volume in mm^3 -> divide by 1000 for ml
  const volMm3 = ((Math.PI * h) / 3) * (r0 * r0 + r0 * r1 + r1 * r1);
  return volMm3 / 1000;
}

/**
 * Invert volume (ml) to height (mm) via binary search
 */
export function heightMmForVolume(volumeMl: number): number {
  if (volumeMl <= 0) return 0;
  let lo = 0;
  let hi: number = V60_GEOMETRY.maxHeightMm;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) * 0.5;
    if (coneVolumeAtHeightMm(mid) < volumeMl) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) * 0.5;
}
