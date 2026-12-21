/**
 * Smart Footpath Spawn Guard & Forward Proximity Sensor Alarm + Auto-Brake Engine
 *
 * Guarantees:
 *  - Vehicles NEVER spawn on footpaths/sidewalks (always snapped cleanly inside asphalt carriageway).
 *  - Real-time forward proximity scan detects footpaths, solid walls/buildings, vehicles & sidewalk robots.
 *  - Triggers sensor alarm + automatic emergency brake when approaching danger while driving.
 */

export interface FootpathSurfaceSample {
  onRoad: boolean;
  signedLateral: number;
  sample: {
    x: number;
    z: number;
    rx: number;
    rz: number;
  };
}

export interface SafeSpawnOptions {
  roadHalfWidth: number;
  safeMarginFromCurbM?: number;
  skipIfOffNetwork?: boolean;
}

/**
 * Ensures a ground vehicle spawn/restore coordinate NEVER lands on a footpath/sidewalk.
 * If the road query indicates footpath encroachment within `roadHalfWidth + 4.0`,
 * smoothly shifts the spawn laterally back onto the nearest asphalt carriageway lane.
 */
export function ensureOffFootpathSpawn(
  x: number,
  z: number,
  querySurface: (qx: number, qz: number) => FootpathSurfaceSample,
  options: SafeSpawnOptions
): { x: number; z: number; corrected: boolean } {
  const margin = options.safeMarginFromCurbM ?? 1.85;
  const maxSafeLateral = Math.max(1.2, options.roadHalfWidth - margin);
  const q = querySurface(x, z);

  // Deliberate off-network landmark pads (airport tarmac, harbor, open courtyard) remain untouched.
  if (!q.onRoad && options.skipIfOffNetwork !== false) {
    if (Math.abs(q.signedLateral) > options.roadHalfWidth + 4.2) {
      return { x, z, corrected: false };
    }
  }

  if (Math.abs(q.signedLateral) > maxSafeLateral) {
    const clampedLat = Math.sign(q.signedLateral || 1) * maxSafeLateral;
    return {
      x: q.sample.x + q.sample.rx * clampedLat,
      z: q.sample.z + q.sample.rz * clampedLat,
      corrected: true,
    };
  }

  return { x, z, corrected: false };
}

export interface ForwardSensorInput {
  x: number;
  z: number;
  headingRad: number;
  speedMs: number;
  obstacles: ReadonlyArray<{ x: number; z: number; radiusM: number }>;
  isFootpathAt: (sx: number, sz: number) => boolean;
  isStaticBlockedAt: (sx: number, sz: number) => boolean;
}

export type ForwardHazardKind = 'none' | 'footpath' | 'wall' | 'vehicle';

export interface ForwardSensorOutput {
  alarmActive: boolean;
  triggerAutoBrake: boolean;
  hazardKind: ForwardHazardKind;
  minDistM: number;
  reasonMl: string | null;
}

/**
 * Forward Safety Sensor (both manual driving & smart auto-drive).
 * Scans center + ±16° forward cone scaled to speed so footpath encroachment,
 * walls/buildings, and stopped vehicles/robots trigger warning beep + smooth auto-brake.
 */
export function evaluateForwardSafetySensor(
  input: ForwardSensorInput
): ForwardSensorOutput {
  const absSpd = Math.abs(input.speedMs);
  if (absSpd < 1.0) {
    return {
      alarmActive: false,
      triggerAutoBrake: false,
      hazardKind: 'none',
      minDistM: Infinity,
      reasonMl: null,
    };
  }

  const directionSign = input.speedMs >= 0 ? 1 : -1;
  const maxScanM = Math.min(11.5, Math.max(4.6, 3.6 + absSpd * 0.42));
  const autoBrakeDistM = Math.min(6.4, Math.max(3.6, 2.8 + absSpd * 0.22));
  const scanAnglesRad = directionSign > 0 ? [-0.26, 0, 0.26] : [Math.PI - 0.24, Math.PI, Math.PI + 0.24];

  let minDistM = Infinity;
  let hazardKind: ForwardHazardKind = 'none';

  for (let a = 0; a < scanAnglesRad.length; a++) {
    const rad = input.headingRad + scanAnglesRad[a];
    const dx = -Math.sin(rad);
    const dz = -Math.cos(rad);
    for (let step = 2.0; step <= maxScanM; step += 1.35) {
      const sx = input.x + dx * step;
      const sz = input.z + dz * step;

      if (input.isStaticBlockedAt(sx, sz)) {
        if (step < minDistM) {
          minDistM = step;
          hazardKind = 'wall';
        }
        break;
      }

      if (input.isFootpathAt(sx, sz)) {
        if (step < minDistM) {
          minDistM = step;
          hazardKind = 'footpath';
        }
        break;
      }

      let hitVehicle = false;
      for (let i = 0; i < input.obstacles.length; i++) {
        const ob = input.obstacles[i];
        if (Math.hypot(sx - ob.x, sz - ob.z) <= ob.radiusM + 1.25) {
          if (step < minDistM) {
            minDistM = step;
            hazardKind = 'vehicle';
          }
          hitVehicle = true;
          break;
        }
      }
      if (hitVehicle) break;
    }
  }

  if (hazardKind === 'none') {
    return {
      alarmActive: false,
      triggerAutoBrake: false,
      hazardKind: 'none',
      minDistM,
      reasonMl: null,
    };
  }

  const triggerAutoBrake = minDistM <= autoBrakeDistM;
  const reasonMl =
    hazardKind === 'footpath'
      ? triggerAutoBrake
        ? '🚨 ഫൂട്ട്പാത്ത് സെൻസർ! ഓട്ടോ ബ്രേക്ക് പ്രവർത്തിച്ചു — റോഡിലേക്ക് തിരിക്കൂ.'
        : '⚠️ ഫൂട്ട്പാത്ത് അടുത്തുണ്ട് — ഇടത് വശം ശ്രദ്ധിക്കൂ!'
      : hazardKind === 'vehicle'
      ? triggerAutoBrake
        ? '🚨 മുന്നിൽ വാഹനം/തടസ്സം! ഓട്ടോ ബ്രേക്ക് പ്രവർത്തിച്ചു.'
        : '⚠️ മുന്നിൽ വാഹനം അടുത്തുണ്ട് — വേഗത കുറയ്ക്കൂ.'
      : triggerAutoBrake
      ? '🚨 മുന്നിൽ മതിൽ/കെട്ടിടം! ഓട്ടോ ബ്രേക്ക് പ്രവർത്തിച്ചു.'
      : '⚠️ മുന്നിൽ കെട്ടിടം/മതിൽ അടുത്തുണ്ട്.';

  return {
    alarmActive: true,
    triggerAutoBrake,
    hazardKind,
    minDistM,
    reasonMl,
  };
}
