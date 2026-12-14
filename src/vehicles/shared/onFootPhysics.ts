/**
 * Shared On-Foot POV Locomotion Physics (strictly aniconic first-person controller).
 * Includes sprint, jump gravity, shoreline water-guard with bridge deck exemption,
 * and circular Kerala island coastal clamping.
 */

import { isNavigableWaterAt } from '../../world/infrastructure/waterways';
import {
  AIRPORT_WORLD_SPEC,
  MAHALLU_ISLAND_COAST_RADIUS,
  MAHALLU_LANDMARKS,
  getCrossWestElevation,
  isInsideAirportAirside,
  sampleEdgeAtT,
} from '../../utils/mahalluLoopRoute';
import {
  checkAlBayanTownshipSolidCollision,
} from '../../world/districts/al-bayan-township/alBayanTownshipSpecs';

export interface OnFootPoseState {
  x: number;
  z: number;
  y: number;
  vy: number;
  yaw: number;
  pitch: number;
  grounded: boolean;
}

export interface OnFootInputState {
  moveForward: number; // -1..1
  moveRight: number; // -1..1
  lookYawDelta: number;
  lookPitchDelta: number;
  sprint: boolean;
  jumpPressed: boolean;
  dt: number;
  freeRoam?: boolean;
  madrasaGateOpen?: boolean;
  masjidGateOpen?: boolean;
  isFridayJumuah?: boolean;
}

export interface SolidWorldCollisionOptions {
  freeRoam: boolean;
  madrasaGateOpen: boolean;
  masjidGateOpen: boolean;
  isFridayJumuah?: boolean;
  entityRadiusM?: number;
  checkAirportAirside?: boolean;
}

export interface SolidWorldCollisionResult {
  blocked: boolean;
  reasonMl: string | null;
  kind: 'none' | 'wall' | 'closed_gate' | 'building' | 'airport_wall';
}

const WALLED_COMPOUND_IDS = new Set([
  'masjid',
  'madrasa',
  'hospital',
  'school',
  'skssf_office',
  'samastha_office',
  'general_madrasa',
  'sahachari_center',
  'library',
]);

/**
 * Oriented solid building footprint dimensions (in building-local coordinates:
 * `localFwd` faces the road; `localRight` runs parallel to the road).
 * Front edges stop behind `frontOffset = 5.4m` so walkable verandah interior spots
 * (at `frontOffset = 6.2m–6.8m`) and front parking aprons stay 100% accessible,
 * while solid walls and building structures can NEVER be walked or driven through!
 */
const BUILDING_SOLID_FOOTPRINTS: Record<
  string,
  { halfRight: number; frontMax: number; backMin: number }
> = {
  masjid: { halfRight: 8.2, frontMax: 4.4, backMin: -7.5 },
  madrasa: { halfRight: 8.0, frontMax: 4.4, backMin: -7.0 },
  hospital: { halfRight: 7.4, frontMax: 4.5, backMin: -6.5 },
  school: { halfRight: 7.6, frontMax: 4.5, backMin: -6.5 },
  auditorium: { halfRight: 8.0, frontMax: 4.8, backMin: -7.2 },
  supermarket: { halfRight: 7.4, frontMax: 4.6, backMin: -6.2 },
  skssf_office: { halfRight: 6.2, frontMax: 4.4, backMin: -5.5 },
  samastha_office: { halfRight: 6.2, frontMax: 4.4, backMin: -5.5 },
  general_madrasa: { halfRight: 6.8, frontMax: 4.4, backMin: -6.0 },
  sahachari_center: { halfRight: 6.4, frontMax: 4.4, backMin: -5.5 },
  fire_station: { halfRight: 7.0, frontMax: 4.2, backMin: -6.5 },
  library: { halfRight: 6.0, frontMax: 4.4, backMin: -5.4 },
  // Petrol pump has an open drive-through canopy — only the back cashier office is solid
  petrol_pump: { halfRight: 4.2, frontMax: -2.2, backMin: -7.4 },
  // Construction site central crane/structure core
  construction_site: { halfRight: 5.5, frontMax: 3.6, backMin: -5.5 },
};

/**
 * Unified solid collision check for both On-Foot POV walking and Ground Vehicles:
 * 1. Compound perimeter walls & closed gates (front, sides, back)
 * 2. Solid Mahallu building structures (never clip through walls/buildings)
 * 3. Airport Terminal building walls & Airside Security Perimeter / Closed Gate
 */
export function checkSolidWorldCollision(
  prevX: number,
  prevZ: number,
  candX: number,
  candZ: number,
  opts: SolidWorldCollisionOptions
): SolidWorldCollisionResult {
  const pad = opts.entityRadiusM ?? 0.65;

  // 1. Compound perimeter walls & closed gates
  for (let i = 0; i < MAHALLU_LANDMARKS.length; i++) {
    const lm = MAHALLU_LANDMARKS[i];
    if (WALLED_COMPOUND_IDS.has(lm.id)) {
      const edgeS = sampleEdgeAtT(lm.edgeId, lm.t);
      const px = prevX - edgeS.x;
      const pz = prevZ - edgeS.z;
      const prevAlong = px * edgeS.tx + pz * edgeS.tz;
      const prevInward = (px * edgeS.rx + pz * edgeS.rz) * lm.side;

      const cx = candX - edgeS.x;
      const cz = candZ - edgeS.z;
      const nextAlong = cx * edgeS.tx + cz * edgeS.tz;
      const nextInward = (cx * edgeS.rx + cz * edgeS.rz) * lm.side;

      const nearCompound =
        (Math.abs(nextAlong) <= 15.5 || Math.abs(prevAlong) <= 15.5) &&
        (nextInward >= 4.5 || prevInward >= 4.5) &&
        (nextInward <= 28.0 || prevInward <= 28.0);

      if (nearCompound) {
        const isGateOpen =
          opts.freeRoam ||
          (lm.id === 'madrasa'
            ? opts.madrasaGateOpen
            : lm.id === 'masjid'
            ? opts.masjidGateOpen || Boolean(opts.isFridayJumuah)
            : true);
        const gateHalfW = opts.freeRoam
          ? Math.max(3.2, 4.15 - pad * 0.25)
          : Math.max(2.1, 3.65 - pad * 0.45);
        const wallLineFront = 7.6;
        const wallLineBack = 24.2;
        const wallHalfSide = 12.2;

        // Crossing front perimeter wall or closed gate
        const crossedFront =
          (prevInward < wallLineFront && nextInward >= wallLineFront - pad * 0.35) ||
          (prevInward > wallLineFront && nextInward <= wallLineFront + pad * 0.35);
        if (crossedFront && Math.abs(nextAlong) <= wallHalfSide + pad) {
          if (Math.abs(nextAlong) > gateHalfW) {
            return {
              blocked: true,
              kind: 'wall',
              reasonMl: '🧱 മതിലിലൂടെ കടക്കാനാവില്ല — പ്രധാന ഗേറ്റിലൂടെ മാത്രം കയറൂ!',
            };
          }
          if (!isGateOpen) {
            return {
              blocked: true,
              kind: 'closed_gate',
              reasonMl:
                lm.id === 'madrasa'
                  ? '🔒 അൽബിർ മദ്രസ ഗേറ്റ് അടച്ചിരിക്കുകയാണ്! ആദ്യ മിഷൻ പൂർത്തിയാക്കൂ.'
                  : '🔒 ഗേറ്റ് അടച്ചിരിക്കുകയാണ്!',
            };
          }
        }

        // Crossing side compound walls
        if (
          (nextInward >= wallLineFront - pad && nextInward <= wallLineBack + pad) ||
          (prevInward >= wallLineFront - pad && prevInward <= wallLineBack + pad)
        ) {
          const crossedLeft =
            (prevAlong < -wallHalfSide && nextAlong >= -wallHalfSide - pad * 0.35) ||
            (prevAlong > -wallHalfSide && nextAlong <= -wallHalfSide + pad * 0.35);
          const crossedRight =
            (prevAlong > wallHalfSide && nextAlong <= wallHalfSide + pad * 0.35) ||
            (prevAlong < wallHalfSide && nextAlong >= wallHalfSide - pad * 0.35);
          if (crossedLeft || crossedRight) {
            return {
              blocked: true,
              kind: 'wall',
              reasonMl: '🧱 മതിലിലൂടെ കടക്കാനാവില്ല — മുൻവശത്തെ ഗേറ്റ് ഉപയോഗിക്കൂ!',
            };
          }
        }

        // Crossing back compound wall
        const crossedBack =
          (prevInward < wallLineBack && nextInward >= wallLineBack - pad * 0.35) ||
          (prevInward > wallLineBack && nextInward <= wallLineBack + pad * 0.35);
        if (crossedBack && Math.abs(nextAlong) <= wallHalfSide + pad) {
          return {
            blocked: true,
            kind: 'wall',
            reasonMl: '🧱 പിൻമതിൽ — പ്രധാന ഗേറ്റിലൂടെ മാത്രം പ്രവേശിക്കൂ!',
          };
        }
      }
    }

    // 2. Solid Building Structure Footprint (OBB aligned with landmark heading)
    const fp = BUILDING_SOLID_FOOTPRINTS[lm.id];
    if (fp) {
      const dx = candX - lm.x;
      const dz = candZ - lm.z;
      if (dx * dx + dz * dz < 225) {
        const fwdX = Math.sin(lm.headingRad);
        const fwdZ = Math.cos(lm.headingRad);
        const rightX = Math.cos(lm.headingRad);
        const rightZ = -Math.sin(lm.headingRad);
        const localFwd = dx * fwdX + dz * fwdZ;
        const localRight = dx * rightX + dz * rightZ;
        if (
          Math.abs(localRight) <= fp.halfRight + pad &&
          localFwd >= fp.backMin - pad &&
          localFwd <= fp.frontMax + pad
        ) {
          // Only block if moving deeper inside or entering from outside (allows stepping out if ever spawned near wall)
          const pdx = prevX - lm.x;
          const pdz = prevZ - lm.z;
          const prevFwd = pdx * fwdX + pdz * fwdZ;
          const prevRight = pdx * rightX + pdz * rightZ;
          const prevInside =
            Math.abs(prevRight) <= fp.halfRight + pad &&
            prevFwd >= fp.backMin - pad &&
            prevFwd <= fp.frontMax + pad;
          const distNow = dx * dx + dz * dz;
          const distPrev = pdx * pdx + pdz * pdz;
          if (!prevInside || distNow <= distPrev) {
            return {
              blocked: true,
              kind: 'building',
              reasonMl: `🏢 ${lm.shortMl} കെട്ടിടത്തിന്റെ ഭിത്തിയിലൂടെ കടക്കാനാവില്ല!`,
            };
          }
        }
      }
    }
  }

  // 3. Airport Terminal solid building walls (open front & rear doors walkable in Free Roam!)
  const termHalfW = AIRPORT_WORLD_SPEC.terminalWidth * 0.5 - 1.5;
  const termHalfD = AIRPORT_WORLD_SPEC.terminalDepth * 0.5 - 2.0;
  const tDx = candX - AIRPORT_WORLD_SPEC.terminalX;
  const tDz = candZ - AIRPORT_WORLD_SPEC.terminalZ;
  const isOnFootInFreeRoam = Boolean(opts.freeRoam) && pad <= 0.9;
  if (!isOnFootInFreeRoam && Math.abs(tDx) <= termHalfW + pad && Math.abs(tDz) <= termHalfD + pad) {
    const pTDx = prevX - AIRPORT_WORLD_SPEC.terminalX;
    const pTDz = prevZ - AIRPORT_WORLD_SPEC.terminalZ;
    const prevInTerm = Math.abs(pTDx) <= termHalfW + pad && Math.abs(pTDz) <= termHalfD + pad;
    if (!prevInTerm || tDx * tDx + tDz * tDz <= pTDx * pTDx + pTDz * pTDz) {
      return {
        blocked: true,
        kind: 'building',
        reasonMl: '✈️ എയർപോർട്ട് ടെർമിനൽ ഭിത്തിയിലൂടെ കടക്കാനാവില്ല!',
      };
    }
  }

  // 4. Airport Airside Security Wall & Closed Gate (when not in Free Roam)
  if ((opts.checkAirportAirside ?? true) && !opts.freeRoam && isInsideAirportAirside(candX, candZ)) {
    return {
      blocked: true,
      kind: 'airport_wall',
      reasonMl: '✈️ എയർപോർട്ട് സുരക്ഷാ മതിലും ഗേറ്റും അടച്ചിരിക്കുന്നു! ഫ്രീ റോമിൽ തുറക്കും.',
    };
  }

  // 5. Al-Bayan Township District buildings & compound walls (gates open ONLY in Free Roam!)
  const alBayanHit = checkAlBayanTownshipSolidCollision(
    candX,
    candZ,
    pad,
    Boolean(opts.freeRoam)
  );
  if (alBayanHit.blocked) {
    return {
      blocked: true,
      kind: 'building',
      reasonMl: `🏛️ ${alBayanHit.hitLabelMl ?? 'അൽ ബയാൻ ടൗൺഷിപ്പ്'} — പ്രധാന ഗേറ്റിലൂടെ മാത്രം പ്രവേശിക്കൂ!`,
    };
  }

  return { blocked: false, reasonMl: null, kind: 'none' };
}

export const ON_FOOT_WALK_SPEED_MS = 4.6;
export const ON_FOOT_SPRINT_SPEED_MS = 7.4;
export const ON_FOOT_JUMP_VELOCITY_MS = 5.8;
export const ON_FOOT_GRAVITY_MS2 = 16.5;

export function stepOnFootPhysics(
  pose: OnFootPoseState,
  input: OnFootInputState
): OnFootPoseState {
  const dt = Math.max(0.001, Math.min(0.06, input.dt));
  const yaw = pose.yaw + input.lookYawDelta;
  const pitch = Math.max(-0.85, Math.min(0.85, pose.pitch + input.lookPitchDelta));

  const speed = input.sprint ? ON_FOOT_SPRINT_SPEED_MS : ON_FOOT_WALK_SPEED_MS;
  const fwdX = Math.sin(yaw);
  const fwdZ = Math.cos(yaw);
  const rightX = Math.cos(yaw);
  const rightZ = -Math.sin(yaw);

  let vx = (fwdX * input.moveForward + rightX * input.moveRight) * speed;
  let vz = (fwdZ * input.moveForward + rightZ * input.moveRight) * speed;
  const mag = Math.hypot(vx, vz);
  if (mag > speed) {
    vx = (vx / mag) * speed;
    vz = (vz / mag) * speed;
  }

  let nextX = pose.x + vx * dt;
  let nextZ = pose.z + vz * dt;

  // Keep on-foot camera safely inside coastal shoreline
  const distFromCenter = Math.hypot(nextX, nextZ);
  const maxFootRadius = MAHALLU_ISLAND_COAST_RADIUS - 2.5;
  if (distFromCenter > maxFootRadius && distFromCenter > 0.001) {
    const scale = maxFootRadius / distFromCenter;
    nextX *= scale;
    nextZ *= scale;
  }

  // Solid building, wall & closed-gate collision enforcement
  const solidHit = checkSolidWorldCollision(pose.x, pose.z, nextX, nextZ, {
    freeRoam: Boolean(input.freeRoam),
    madrasaGateOpen: Boolean(input.madrasaGateOpen),
    masjidGateOpen: Boolean(input.masjidGateOpen),
    isFridayJumuah: Boolean(input.isFridayJumuah),
    entityRadiusM: 0.65,
  });
  if (solidHit.blocked) {
    nextX = pose.x;
    nextZ = pose.z;
  }

  // Overpass / Underpass lateral guardrail & retaining-wall check
  const prevCrossY = Math.abs(pose.z) <= 6.2 ? getCrossWestElevation(pose.x).y : 0;
  const candCrossY = Math.abs(nextZ) <= 6.2 ? getCrossWestElevation(nextX).y : 0;
  if (Math.abs(prevCrossY) > 0.75 && Math.abs(nextZ) > 5.45) {
    // Keep pedestrian safely inside overpass parapets / underpass retaining walls
    nextZ = Math.sign(nextZ) * 5.45;
  } else if (Math.abs(prevCrossY) <= 0.75 && Math.abs(pose.z) > 5.8 && Math.abs(nextZ) <= 5.8 && candCrossY < -1.1) {
    // Prevent stepping sideways off surface ground down into the sunken underpass trench
    nextZ = pose.z;
  }

  // Shoreline water guard: prevent walking into deep navigable river/canal unless on an elevated bridge deck
  const bridgeElevation = Math.abs(nextZ) < 12 ? getCrossWestElevation(nextX).y : 0;
  if (bridgeElevation < 0.8 && isNavigableWaterAt(nextX, nextZ)) {
    nextX = pose.x;
    nextZ = pose.z;
  }

  const groundY = Math.abs(nextZ) <= 6.2 ? getCrossWestElevation(nextX).y : 0;
  let vy = pose.vy;
  let y = pose.y;
  let grounded = pose.grounded;

  if (input.jumpPressed && grounded) {
    vy = ON_FOOT_JUMP_VELOCITY_MS;
    grounded = false;
  }

  vy -= ON_FOOT_GRAVITY_MS2 * dt;
  y += vy * dt;

  if (y <= groundY) {
    y = groundY;
    vy = 0;
    grounded = true;
  }

  return { x: nextX, z: nextZ, y, vy, yaw, pitch, grounded };
}
