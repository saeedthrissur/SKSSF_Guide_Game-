/**
 * Shared On-Foot POV Locomotion Physics (strictly aniconic first-person controller).
 *
 * Enforces:
 *  - Zero phantom/invisible walls: compound walls exist ONLY where physically rendered (Masjid & Madrasa)
 *  - True solid building & house collision (including all Kerala houses & Summit Village bamboo huts)
 *  - Unified vertical elevation sync across Overpass/Underpass, Railway Station steps & raised platforms,
 *    Al-Bayan Township Overbridge, Kunnummal Mountain Spiral Road, Trekking Trail & Summit Village
 *  - Solid cliff safety guard walls at Kunnummal Summit & Al-Bayan Overbridge parapets
 *  - Shoreline water-guard with elevated bridge deck exemption & circular coastal clamping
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
import {
  KUNNUMMAL_MOUNTAIN_SPEC,
  clampAgainstAlBayanBridgeParapets,
  clampAgainstMountainSafetyWalls,
  getWorldWalkableElevationAt,
} from '../../world/infrastructure/elevation/walkableElevation';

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

/**
 * Strictly matches ONLY compounds that have physically rendered 3D compound perimeter walls!
 * Eliminates all phantom / invisible walls (അദൃശ്യ മതിലുകൾ) around open-front landmarks!
 */
const WALLED_COMPOUND_IDS = new Set(['masjid', 'madrasa']);

/**
 * Oriented solid building footprint dimensions (in building-local coordinates:
 * `localFwd` faces the road; `localRight` runs parallel to the road).
 * Front edges stop cleanly behind walkable verandah/porch zones while keeping
 * every building wall and Kerala house 100% solid (never walk or drive through!).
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

/** Default solid footprint for all residential Kerala houses (വീടുകൾ) & generic solid landmarks */
const HOUSE_SOLID_FOOTPRINT = { halfRight: 4.4, frontMax: 3.5, backMin: -3.7 } as const;

/**
 * Unified solid collision check for both On-Foot POV walking and Ground Vehicles:
 * 1. Physically rendered Masjid & Madrasa compound walls & gates (zero phantom walls!)
 * 2. Solid Mahallu buildings AND all Kerala residential houses (never clip through houses!)
 * 3. Airport Terminal building walls & Airside Security Perimeter
 * 4. Al-Bayan Township District buildings & compound walls (Grand Masjid gate opens during prayer too!)
 * 5. Kunnummal Summit Village aniconic bamboo huts (മുളവീടുകൾ)
 */
export function checkSolidWorldCollision(
  prevX: number,
  prevZ: number,
  candX: number,
  candZ: number,
  opts: SolidWorldCollisionOptions
): SolidWorldCollisionResult {
  const pad = opts.entityRadiusM ?? 0.65;

  // 1. Compound perimeter walls (ONLY Masjid & Madrasa where walls actually exist!)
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
        (Math.abs(nextAlong) <= 13.0 || Math.abs(prevAlong) <= 13.0) &&
        (nextInward >= 4.5 || prevInward >= 4.5) &&
        (nextInward <= 34.0 || prevInward <= 34.0);

      if (nearCompound) {
        const isGateOpen =
          opts.freeRoam ||
          (lm.id === 'madrasa'
            ? opts.madrasaGateOpen
            : lm.id === 'masjid'
            ? opts.masjidGateOpen || Boolean(opts.isFridayJumuah)
            : true);
        const gateHalfW = opts.freeRoam
          ? Math.max(3.4, 4.15 - pad * 0.25)
          : Math.max(2.3, 3.75 - pad * 0.45);
        // Exact visual wall coordinates matching addCompoundWallSeg in AnnouncementJeep3DScene.tsx
        const wallLineFront = 7.6;
        const wallLineBack = 32.0;
        const wallHalfSide = 9.4;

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

    // 2. Solid Building & House Structure Footprint (OBB aligned with landmark heading)
    const isHouseLandmark = lm.id.includes('house');
    const fp =
      BUILDING_SOLID_FOOTPRINTS[lm.id] ??
      (isHouseLandmark ? HOUSE_SOLID_FOOTPRINT : undefined);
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
          // Only block if moving deeper inside or entering from outside (allows stepping out if spawned near wall)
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
              reasonMl: isHouseLandmark
                ? '🏠 വീടിന്റെ ഭിത്തിയിലൂടെ കടക്കാനാവില്ല!'
                : `🏢 ${lm.shortMl} കെട്ടിടത്തിന്റെ ഭിത്തിയിലൂടെ കടക്കാനാവില്ല!`,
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

  // 5. Al-Bayan Township District buildings & compound walls (Grand Masjid gate opens during Azan/prayer too!)
  const alBayanGatesOpen = Boolean(opts.freeRoam) || Boolean(opts.masjidGateOpen) || Boolean(opts.isFridayJumuah);
  const alBayanHit = checkAlBayanTownshipSolidCollision(
    candX,
    candZ,
    pad,
    alBayanGatesOpen
  );
  if (alBayanHit.blocked) {
    return {
      blocked: true,
      kind: 'building',
      reasonMl: `🏛️ ${alBayanHit.hitLabelMl ?? 'അൽ ബയാൻ ടൗൺഷിപ്പ്'} — പ്രധാന ഗേറ്റിലൂടെ മാത്രം പ്രവേശിക്കൂ!`,
    };
  }

  // 6. Kunnummal Summit Village bamboo huts (മുളവീടുകൾ) solid footprints
  const mCx = KUNNUMMAL_MOUNTAIN_SPEC.centerX;
  const mCz = KUNNUMMAL_MOUNTAIN_SPEC.centerZ;
  if (Math.hypot(candX - mCx, candZ - mCz) < KUNNUMMAL_MOUNTAIN_SPEC.summitRadiusM + 4) {
    for (const hut of KUNNUMMAL_MOUNTAIN_SPEC.bambooHuts) {
      const hx = mCx + hut.offsetX;
      const hz = mCz + hut.offsetZ;
      const dHut = Math.hypot(candX - hx, candZ - hz);
      const prevDHut = Math.hypot(prevX - hx, prevZ - hz);
      if (dHut < 3.4 + pad && dHut <= prevDHut) {
        return {
          blocked: true,
          kind: 'building',
          reasonMl: `🎋 ${hut.nameMl} ഭിത്തിയിലൂടെ കടക്കാനാവില്ല!`,
        };
      }
    }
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

  // Keep on-foot camera inside island shoreline when in Malabar, or allow global continent roaming outside
  const curDist = Math.hypot(pose.x, pose.z);
  const distFromCenter = Math.hypot(nextX, nextZ);
  const maxFootRadius = MAHALLU_ISLAND_COAST_RADIUS - 2.5;
  if (curDist <= MAHALLU_ISLAND_COAST_RADIUS + 20 && distFromCenter > maxFootRadius && distFromCenter > 0.001) {
    const scale = maxFootRadius / distFromCenter;
    nextX *= scale;
    nextZ *= scale;
  } else if (distFromCenter > 48000 && distFromCenter > 0.001) {
    const scale = 48000 / distFromCenter;
    nextX *= scale;
    nextZ *= scale;
  }

  // Solid building, house, wall & closed-gate collision enforcement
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

  // Summit Village & Spiral Road solid cliff safety walls (impossible to fall or jump off!)
  const mtnGuard = clampAgainstMountainSafetyWalls(pose.x, pose.z, nextX, nextZ, pose.y);
  nextX = mtnGuard.x;
  nextZ = mtnGuard.z;

  // Al-Bayan Overbridge concrete parapet safety guardrails
  const bridgeGuard = clampAgainstAlBayanBridgeParapets(pose.x, pose.z, nextX, nextZ);
  nextX = bridgeGuard.x;
  nextZ = bridgeGuard.z;

  // Overpass / Underpass lateral guardrail & retaining-wall check
  const prevCrossY = Math.abs(pose.z) <= 6.2 ? getCrossWestElevation(pose.x).y : 0;
  const candCrossY = Math.abs(nextZ) <= 6.2 ? getCrossWestElevation(nextX).y : 0;
  if (Math.abs(prevCrossY) > 0.75 && Math.abs(nextZ) > 5.45) {
    nextZ = Math.sign(nextZ) * 5.45;
  } else if (Math.abs(prevCrossY) <= 0.75 && Math.abs(pose.z) > 5.8 && Math.abs(nextZ) <= 5.8 && candCrossY < -1.1) {
    nextZ = pose.z;
  }

  // Unified Walkable Elevation (Metro/Monorail/Skywalk Platforms & Stairs, Overpass/Underpass, Railway Steps, Al-Bayan Overbridge, Mountain)
  const elevInfo = getWorldWalkableElevationAt(nextX, nextZ, pose.y);
  const groundY = elevInfo.y;

  // Shoreline water guard: prevent walking into deep navigable river/canal unless on an elevated bridge/station deck
  if (groundY < 0.8 && isNavigableWaterAt(nextX, nextZ)) {
    nextX = pose.x;
    nextZ = pose.z;
  }

  const finalElev = getWorldWalkableElevationAt(nextX, nextZ, pose.y);
  let finalGroundY = finalElev.y;
  // Prevent accidentally slipping sideways off an elevated staircase or platform deck (>2.2m high) into empty air
  if (pose.y > 1.8 && finalGroundY < pose.y - 2.4 && !input.jumpPressed) {
    const stayElev = getWorldWalkableElevationAt(pose.x, pose.z, pose.y);
    if (stayElev.y > 1.5) {
      nextX = pose.x;
      nextZ = pose.z;
      finalGroundY = stayElev.y;
    }
  }

  let vy = pose.vy;
  let y = pose.y;
  let grounded = pose.grounded;

  if (input.jumpPressed && grounded) {
    vy = ON_FOOT_JUMP_VELOCITY_MS;
    grounded = false;
  }

  // Smooth step-up / step-down when walking on Metro/Skywalk stairs, ramps, overbridge, or mountain trail!
  const stepDiff = finalGroundY - y;
  if (grounded && stepDiff > -1.35 && stepDiff <= 1.65) {
    y = finalGroundY;
    vy = 0;
    grounded = true;
  } else {
    vy -= ON_FOOT_GRAVITY_MS2 * dt;
    y += vy * dt;

    if (y <= finalGroundY) {
      y = finalGroundY;
      vy = 0;
      grounded = true;
    }
  }

  return { x: nextX, z: nextZ, y, vy, yaw, pitch, grounded };
}
