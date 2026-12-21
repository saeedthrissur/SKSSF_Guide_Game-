/**
 * Amphibious Coastal Seaplane — Takeoff Speed & Smooth Altitude Ceiling Specs
 * Pure TypeScript flight constants (zero Three.js imports) shared between
 * simulation loop, 3D scene rig, and navigation minimap zoom scaling.
 */

export const SEAPLANE_TAKEOFF_SPEED_KMH = 18;
export const SEAPLANE_MAX_SPEED_KMH = 68;
export const SEAPLANE_MAX_ALTITUDE_M = 36;

export function computeSeaplaneLiftAltitudeM(absSpeedKmh: number): number {
  const speed = Math.abs(absSpeedKmh);
  if (speed <= SEAPLANE_TAKEOFF_SPEED_KMH) return 0;
  return Math.min(SEAPLANE_MAX_ALTITUDE_M, (speed - SEAPLANE_TAKEOFF_SPEED_KMH) * 0.95);
}
