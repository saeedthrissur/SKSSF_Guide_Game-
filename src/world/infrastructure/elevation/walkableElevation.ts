/**
 * Unified Walkable & Drivable Elevation + Summit Safety Guard System
 *
 * Pure deterministic math (zero Three.js allocations) shared by:
 *  - On-foot player physics & camera vertical sync (stairs, station platforms, overbridges, mountain trails)
 *  - Land vehicle elevation sync (Overpass/Underpass, Al-Bayan Overbridge, Mountain Spiral Road)
 *  - 3D World Builders (exact match between visual decks/stairs/roads and physical height!)
 *
 * Covers:
 *  1. Cross-West Overpass (+5.6m) & Underpass (-3.8m)
 *  2. Railway Station Steps/Ramps & Raised Platforms (+1.05m) at East & South Stations
 *  3. Al-Bayan Township Overbridge over East Railway Track (x = 372, z = 80, deckY = +7.8m)
 *  4. Kunnummal Summit Mountain (enlarged NW massif):
 *     - Winding Spiral Road (സ്പൈറൽ വഴി) climbing smoothly from base (y = 0) to Summit Village (+26m)
 *     - Scenic Trekking Path (ട്രെക്കിംഗ് പാത) climbing the south-east ridge
 *     - Flat Summit Village Plateau (3 aniconic bamboo huts `മുളവീടുകൾ`) with SOLID cliff safety walls
 */

import {
  getCrossWestElevation,
  RAILWAY_WORLD_SPEC,
} from '../../../utils/mahalluLoopRoute';
import { queryElevatedTransitWalkableElevation } from '../metro/metroSpecs';
import { querySkywalkWalkableElevation } from '../roads/skywalkRegistry';
import { queryIrcHighwaySurface } from '../../highway/ircHighwaySpecs';

/* ============================================================================
 * 1. AL-BAYAN TOWNSHIP OVERBRIDGE (OVER EAST RAILWAY AT x = 372, z = 80)
 * ========================================================================== */
export const AL_BAYAN_OVERBRIDGE_SPEC = {
  centerX: 372,
  centerZ: 80,
  deckY: 7.8,
  /** Flat elevated bridge deck half-span along X (clears twin railway tracks + catenary masts!) */
  flatHalfSpanX: 16,
  /** Smooth cosine ramp span on west (316..356) & east (388..428) sides */
  rampSpanX: 40,
  /** Full bridge half-width along Z (2 lanes + raised pedestrian walkways + solid concrete parapets) */
  halfWidthZ: 6.4,
  /** Drivable carriageway half-width inside concrete guard walls */
  roadHalfWidthZ: 5.2,
} as const;

export function getAlBayanOverbridgeElevationAt(x: number, z: number): {
  onBridge: boolean;
  y: number;
  slopeX: number;
} {
  const dz = Math.abs(z - AL_BAYAN_OVERBRIDGE_SPEC.centerZ);
  if (dz > AL_BAYAN_OVERBRIDGE_SPEC.halfWidthZ + 0.6) {
    return { onBridge: false, y: 0, slopeX: 0 };
  }
  const dxSigned = x - AL_BAYAN_OVERBRIDGE_SPEC.centerX;
  const dx = Math.abs(dxSigned);
  const { flatHalfSpanX, rampSpanX, deckY } = AL_BAYAN_OVERBRIDGE_SPEC;
  if (dx <= flatHalfSpanX) {
    return { onBridge: true, y: deckY, slopeX: 0 };
  }
  if (dx < flatHalfSpanX + rampSpanX) {
    const u = (dx - flatHalfSpanX) / rampSpanX; // 0 at top -> 1 at ground
    const y = deckY * 0.5 * (1 + Math.cos(Math.PI * u));
    const dyDu = -deckY * 0.5 * Math.PI * Math.sin(Math.PI * u);
    const slopeX = (dyDu / rampSpanX) * (dxSigned >= 0 ? 1 : -1);
    return { onBridge: true, y, slopeX };
  }
  return { onBridge: false, y: 0, slopeX: 0 };
}

/* ============================================================================
 * 2. RAILWAY STATION STEPS, RAMPS & RAISED PLATFORMS (+1.05m)
 * ========================================================================== */
export interface StationPlatformZone {
  id: 'station_north' | 'station_south';
  nameMl: string;
  /** Platform deck center & half-extents */
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  deckY: number;
  /** Step/ramp zone connecting concourse ground (y = 0) up to platform deckY (+1.05m) */
  rampMinX: number;
  rampMaxX: number;
  rampMinZ: number;
  rampMaxZ: number;
  /** Axis along which the ramp rises: '+x', '-x', '+z', or '-z' */
  riseAxis: '+x' | '-x' | '+z' | '-z';
  /** 3D ATM-style Ticket Kiosk exact world coordinates on concourse / platform */
  kioskX: number;
  kioskZ: number;
  kioskY: number;
}

export const STATION_PLATFORM_ZONES: readonly StationPlatformZone[] = [
  {
    // East Railway Station (station_north): platform at x=362.5, z=-10, length=40m along Z, width=5.4m along X
    // Building sits west at x=351.5 -> steps rise from x=356.2 up to x=359.8 (+x)
    id: 'station_north',
    nameMl: 'ഈസ്റ്റ് റെയിൽവേ സ്റ്റേഷൻ',
    minX: 359.6,
    maxX: 365.4,
    minZ: -30.5,
    maxZ: 10.5,
    deckY: 1.05,
    rampMinX: 355.8,
    rampMaxX: 359.8,
    rampMinZ: -24.0,
    rampMaxZ: 4.0,
    riseAxis: '+x',
    kioskX: 355.2,
    kioskZ: -10.0,
    kioskY: 0,
  },
  {
    // South Railway Station (station_south): platform at x=-56, z=332.5, length=40m along X, width=5.4m along Z
    // Building sits north at z=321.5 -> steps rise from z=326.2 up to z=329.8 (+z)
    id: 'station_south',
    nameMl: 'സൗത്ത് റെയിൽവേ സ്റ്റേഷൻ',
    minX: -76.5,
    maxX: -35.5,
    minZ: 329.6,
    maxZ: 335.4,
    deckY: 1.05,
    rampMinX: -70.0,
    rampMaxX: -42.0,
    rampMinZ: 325.8,
    rampMaxZ: 329.8,
    riseAxis: '+z',
    kioskX: -56.0,
    kioskZ: 325.2,
    kioskY: 0,
  },
] as const;

export function getRailwayStationElevationAt(x: number, z: number): {
  onStation: boolean;
  y: number;
  stationId?: 'station_north' | 'station_south';
} {
  for (const st of STATION_PLATFORM_ZONES) {
    // Raised platform deck
    if (x >= st.minX && x <= st.maxX && z >= st.minZ && z <= st.maxZ) {
      return { onStation: true, y: st.deckY, stationId: st.id };
    }
    // Smooth step/ramp approach from station concourse up onto platform!
    if (x >= st.rampMinX && x <= st.rampMaxX && z >= st.rampMinZ && z <= st.rampMaxZ) {
      let t = 0;
      if (st.riseAxis === '+x') {
        t = (x - st.rampMinX) / Math.max(0.1, st.rampMaxX - st.rampMinX);
      } else if (st.riseAxis === '-x') {
        t = (st.rampMaxX - x) / Math.max(0.1, st.rampMaxX - st.rampMinX);
      } else if (st.riseAxis === '+z') {
        t = (z - st.rampMinZ) / Math.max(0.1, st.rampMaxZ - st.rampMinZ);
      } else {
        t = (st.rampMaxZ - z) / Math.max(0.1, st.rampMaxZ - st.rampMinZ);
      }
      t = Math.max(0, Math.min(1, t));
      return { onStation: true, y: st.deckY * t, stationId: st.id };
    }
    // Concourse plinth step (+0.18m) inside station building
    const bdx = Math.abs(x - (st.id === 'station_north' ? 351.5 : -56));
    const bdz = Math.abs(z - (st.id === 'station_north' ? -10 : 321.5));
    if (
      (st.id === 'station_north' && bdx <= 4.6 && bdz <= 11.5) ||
      (st.id === 'station_south' && bdx <= 11.5 && bdz <= 4.6)
    ) {
      return { onStation: true, y: 0.16, stationId: st.id };
    }
  }
  return { onStation: false, y: 0 };
}

/* ============================================================================
 * 3. ENLARGED KUNNUMMAL MOUNTAIN: SPIRAL ROAD, TREKKING TRAIL & SUMMIT VILLAGE
 *    - Located cleanly in the spacious NW hill reserve: center (-316, -342)
 *    - Base radius 86m, Summit plateau radius 24m at height +26.0m
 *    - Winding spiral road (1.35 turns) climbs smoothly from SE base (~ -246, -296)
 *      to the Summit Village entrance, lined with SOLID stone safety guard walls
 *      so neither players nor vehicles can ever fall/jump off cliffs!
 *    - Scenic trekking path ascends the south-east flank with timber step markers
 *    - Summit Village hosts 3 strictly aniconic bamboo huts (മുളവീടുകൾ) & viewpoint
 * ========================================================================== */
export const KUNNUMMAL_MOUNTAIN_SPEC = {
  centerX: -316,
  centerZ: -342,
  baseRadiusM: 86,
  summitRadiusM: 25,
  summitY: 26.0,
  /** Spiral road starts at angle +0.55 rad (SE facing road network) and spirals 1.35 turns up to summit */
  spiralStartAngleRad: 0.52,
  spiralTurns: 1.32,
  spiralStartRadiusM: 80,
  spiralEndRadiusM: 24.5,
  spiralRoadHalfWidthM: 4.4,
  /** Trekking foot trail climbs straight-zigzag up the south ridge */
  trekAngleRad: 1.25,
  trekHalfWidthM: 2.8,
  /** Three strictly aniconic summit bamboo huts (മുളവീടുകൾ) */
  bambooHuts: [
    { id: 'hut_north', nameMl: 'കുന്നുമ്മൽ മുളവീട് 1', offsetX: -10.5, offsetZ: -9.5, rotY: 0.6 },
    { id: 'hut_west', nameMl: 'കുന്നുമ്മൽ മുളവീട് 2', offsetX: -12.5, offsetZ: 7.5, rotY: 1.9 },
    { id: 'hut_east', nameMl: 'കുന്നുമ്മൽ വിശ്രമ കുടിൽ', offsetX: 10.5, offsetZ: -8.0, rotY: -0.9 },
  ] as const,
} as const;

export interface SpiralRoadSample {
  x: number;
  y: number;
  z: number;
  tx: number;
  tz: number;
  radius: number;
  angle: number;
  t: number;
}

export function sampleKunnummalSpiralRoad(tRaw: number): SpiralRoadSample {
  const t = Math.max(0, Math.min(1, tRaw));
  const {
    centerX,
    centerZ,
    spiralStartAngleRad,
    spiralTurns,
    spiralStartRadiusM,
    spiralEndRadiusM,
    summitY,
  } = KUNNUMMAL_MOUNTAIN_SPEC;
  const angle = spiralStartAngleRad + t * Math.PI * 2 * spiralTurns;
  const radius = spiralStartRadiusM + (spiralEndRadiusM - spiralStartRadiusM) * t;
  const x = centerX + Math.cos(angle) * radius;
  const z = centerZ + Math.sin(angle) * radius;
  // Smooth S-curve vertical profile for natural driveable grade (~9%)
  const y = summitY * t;
  const dAngle = Math.PI * 2 * spiralTurns;
  const dRad = spiralEndRadiusM - spiralStartRadiusM;
  const dx = dRad * Math.cos(angle) - radius * Math.sin(angle) * dAngle;
  const dz = dRad * Math.sin(angle) + radius * Math.cos(angle) * dAngle;
  const len = Math.hypot(dx, dz) || 1;
  return { x, y, z, tx: dx / len, tz: dz / len, radius, angle, t };
}

// Precompute 120 spiral road centerline samples once (zero per-frame allocations!)
export const KUNNUMMAL_SPIRAL_SAMPLES: readonly SpiralRoadSample[] = Array.from(
  { length: 121 },
  (_, i) => sampleKunnummalSpiralRoad(i / 120)
);

/**
 * Compute smooth elevation on Kunnummal Mountain (spiral road, trekking trail, or summit village plateau).
 */
export function getKunnummalMountainElevationAt(x: number, z: number): {
  onMountain: boolean;
  onSpiralRoad: boolean;
  onSummitPlateau: boolean;
  onTrekPath: boolean;
  y: number;
  distFromCenter: number;
} {
  const dx = x - KUNNUMMAL_MOUNTAIN_SPEC.centerX;
  const dz = z - KUNNUMMAL_MOUNTAIN_SPEC.centerZ;
  const dist = Math.hypot(dx, dz);
  if (dist > KUNNUMMAL_MOUNTAIN_SPEC.baseRadiusM + 8) {
    return {
      onMountain: false,
      onSpiralRoad: false,
      onSummitPlateau: false,
      onTrekPath: false,
      y: 0,
      distFromCenter: dist,
    };
  }

  // 1. Flat Summit Village Plateau (+26.0m)
  if (dist <= KUNNUMMAL_MOUNTAIN_SPEC.summitRadiusM) {
    return {
      onMountain: true,
      onSpiralRoad: false,
      onSummitPlateau: true,
      onTrekPath: false,
      y: KUNNUMMAL_MOUNTAIN_SPEC.summitY,
      distFromCenter: dist,
    };
  }

  // 2. Winding Spiral Road deck (exact height of nearest spiral sample)
  let bestDistSq = Infinity;
  let bestSample = KUNNUMMAL_SPIRAL_SAMPLES[0];
  for (let i = 0; i < KUNNUMMAL_SPIRAL_SAMPLES.length; i++) {
    const s = KUNNUMMAL_SPIRAL_SAMPLES[i];
    const dSq = (x - s.x) * (x - s.x) + (z - s.z) * (z - s.z);
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestSample = s;
    }
  }
  const distToSpiral = Math.sqrt(bestDistSq);
  if (distToSpiral <= KUNNUMMAL_MOUNTAIN_SPEC.spiralRoadHalfWidthM + 1.2) {
    return {
      onMountain: true,
      onSpiralRoad: true,
      onSummitPlateau: false,
      onTrekPath: false,
      y: bestSample.y,
      distFromCenter: dist,
    };
  }

  // 3. Natural Mountain Slope + Trekking Path along SE ridge
  const span = KUNNUMMAL_MOUNTAIN_SPEC.baseRadiusM - KUNNUMMAL_MOUNTAIN_SPEC.summitRadiusM;
  const u = Math.max(0, Math.min(1, (KUNNUMMAL_MOUNTAIN_SPEC.baseRadiusM - dist) / Math.max(1, span)));
  // Smooth cosine mountain profile
  const slopeY = KUNNUMMAL_MOUNTAIN_SPEC.summitY * (0.5 - 0.5 * Math.cos(Math.PI * u));
  const ang = Math.atan2(dz, dx);
  let angDiff = Math.abs(ang - KUNNUMMAL_MOUNTAIN_SPEC.trekAngleRad);
  if (angDiff > Math.PI) angDiff = Math.PI * 2 - angDiff;
  const onTrekPath = angDiff * dist <= KUNNUMMAL_MOUNTAIN_SPEC.trekHalfWidthM + 0.8 && dist <= KUNNUMMAL_MOUNTAIN_SPEC.baseRadiusM;

  return {
    onMountain: dist <= KUNNUMMAL_MOUNTAIN_SPEC.baseRadiusM,
    onSpiralRoad: false,
    onSummitPlateau: false,
    onTrekPath,
    y: slopeY,
    distFromCenter: dist,
  };
}

/**
 * Summit & Spiral Road Cliff Safety Guard Wall Collision Check:
 * Guarantees that once a player or vehicle is on the Summit Village plateau or high on the Spiral Road,
 * solid parapet safety walls prevent falling or jumping off the cliff edge!
 */
export function clampAgainstMountainSafetyWalls(
  prevX: number,
  prevZ: number,
  nextX: number,
  nextZ: number,
  currentY: number
): { x: number; z: number; blocked: boolean; reasonMl?: string } {
  const { centerX, centerZ, summitRadiusM, summitY, spiralRoadHalfWidthM } = KUNNUMMAL_MOUNTAIN_SPEC;
  const prevDist = Math.hypot(prevX - centerX, prevZ - centerZ);
  const nextDist = Math.hypot(nextX - centerX, nextZ - centerZ);

  // Summit Plateau Safety Perimeter Wall (keeps players safely inside Summit Village except at the road/trek gate!)
  if (currentY >= summitY - 2.5 && prevDist <= summitRadiusM + 1.5 && nextDist > summitRadiusM - 1.2) {
    // Allow clean exit ONLY onto the top of the Spiral Road (t >= 0.94) or top of Trekking Path
    const topRoad = KUNNUMMAL_SPIRAL_SAMPLES[KUNNUMMAL_SPIRAL_SAMPLES.length - 1];
    const nearRoadGate = Math.hypot(nextX - topRoad.x, nextZ - topRoad.z) <= spiralRoadHalfWidthM + 3.2;
    const ang = Math.atan2(nextZ - centerZ, nextX - centerX);
    let trekDiff = Math.abs(ang - KUNNUMMAL_MOUNTAIN_SPEC.trekAngleRad);
    if (trekDiff > Math.PI) trekDiff = Math.PI * 2 - trekDiff;
    const nearTrekGate = trekDiff * nextDist <= 4.2;

    if (!nearRoadGate && !nearTrekGate) {
      const clampedR = summitRadiusM - 1.25;
      const scale = clampedR / Math.max(0.01, nextDist);
      return {
        x: centerX + (nextX - centerX) * scale,
        z: centerZ + (nextZ - centerZ) * scale,
        blocked: true,
        reasonMl: '⛰️ മലമുകളിലെ സുരക്ഷാ ഭിത്തി — താഴേക്ക് ചാടാൻ അനുവാദമില്ല!',
      };
    }
  }

  // Outer guardrail along the elevated Spiral Road (when y > 3.5m) prevents tumbling over the outer cliff!
  if (currentY > 3.5 && prevDist <= KUNNUMMAL_MOUNTAIN_SPEC.baseRadiusM + 2) {
    const prevInfo = getKunnummalMountainElevationAt(prevX, prevZ);
    const nextInfo = getKunnummalMountainElevationAt(nextX, nextZ);
    if (prevInfo.onSpiralRoad && !nextInfo.onSpiralRoad && !nextInfo.onSummitPlateau && !nextInfo.onTrekPath) {
      // Only block outer cliff drops (keep inner hill & road transitions smooth)
      if (nextDist > prevDist + 0.05 && Math.abs(prevInfo.y - nextInfo.y) > 1.4) {
        return {
          x: prevX,
          z: prevZ,
          blocked: true,
          reasonMl: '🚧 സ്പൈറൽ റോഡ് സുരക്ഷാ ഭിത്തി!',
        };
      }
    }
  }

  return { x: nextX, z: nextZ, blocked: false };
}

/**
 * Al-Bayan Overbridge concrete parapet guardrail check: keeps players/vehicles from falling off the +7.8m deck!
 */
export function clampAgainstAlBayanBridgeParapets(
  prevX: number,
  prevZ: number,
  nextX: number,
  nextZ: number
): { x: number; z: number; blocked: boolean; reasonMl?: string } {
  const prevBr = getAlBayanOverbridgeElevationAt(prevX, prevZ);
  if (!prevBr.onBridge || prevBr.y < 1.2) {
    return { x: nextX, z: nextZ, blocked: false };
  }
  const maxLat = AL_BAYAN_OVERBRIDGE_SPEC.halfWidthZ - 0.85;
  const dzNext = nextZ - AL_BAYAN_OVERBRIDGE_SPEC.centerZ;
  if (Math.abs(dzNext) > maxLat) {
    return {
      x: nextX,
      z: AL_BAYAN_OVERBRIDGE_SPEC.centerZ + Math.sign(dzNext) * maxLat,
      blocked: true,
      reasonMl: '🌉 ഓവർ ബ്രിഡ്ജ് സുരക്ഷാ ഭിത്തി!',
    };
  }
  return { x: nextX, z: nextZ, blocked: false };
}

/**
 * Unified Ground / Deck Elevation Query for any (x, z) across the entire Malabar + Al-Bayan World!
 * Used by both on-foot walking physics and land vehicle physics so nothing EVER sinks through
 * overbridges, railway station stairs/platforms, overpass/underpass, or mountain roads!
 */
export function getWorldWalkableElevationAt(
  x: number,
  z: number,
  currentY = 0
): {
  y: number;
  slopeX: number;
  onStairFlight?: boolean;
  surfaceTag:
    | 'ground'
    | 'cross_west'
    | 'al_bayan_overbridge'
    | 'railway_station'
    | 'metro_platform'
    | 'skywalk'
    | 'mountain_spiral'
    | 'mountain_summit'
    | 'mountain_trek'
    | 'mountain_slope'
    | 'irc_highway_overpass';
} {
  // 0A. Elevated Metro & Monorail Spacious Platforms, Concourse Skybridges & Walkable 2-Flight Staircases
  const transitElev = queryElevatedTransitWalkableElevation(x, z, currentY);
  if (transitElev.onTransit) {
    return {
      y: transitElev.y,
      slopeX: 0,
      onStairFlight: transitElev.onStairFlight,
      surfaceTag: 'metro_platform',
    };
  }

  // 0B. Elevated Pedestrian Skywalks (ആകാശപാത) Decks & Walkable 2-Flight Staircases
  const skywalkElev = querySkywalkWalkableElevation(x, z, currentY);
  if (skywalkElev.onSkywalk) {
    return {
      y: skywalkElev.y,
      slopeX: 0,
      onStairFlight: skywalkElev.onStairFlight,
      surfaceTag: 'skywalk',
    };
  }

  // 1. Al-Bayan Overbridge over East Railway Track (x = 372, z = 80) — only engage when already near bridge/ramp level
  const bridge = getAlBayanOverbridgeElevationAt(x, z);
  if (bridge.onBridge && Math.abs(bridge.y - currentY) <= 1.85) {
    return { y: bridge.y, slopeX: bridge.slopeX, surfaceTag: 'al_bayan_overbridge' };
  }

  // 1B. NH-66 IRC 6-Lane Highway Overpass Decks & Ramps (+6.2m grade separation over arterial roads)
  const ircHit = queryIrcHighwaySurface(x, z, currentY);
  if (ircHit.zone === 'main_6lane' && ircHit.y > 0.05 && Math.abs(ircHit.y - currentY) <= 2.1) {
    return { y: ircHit.y, slopeX: ircHit.slopeRad, surfaceTag: 'irc_highway_overpass' };
  }

  // 2. Railway Station Steps/Ramps & Raised Platforms (+1.05m)
  const station = getRailwayStationElevationAt(x, z);
  if (station.onStation) {
    return { y: station.y, slopeX: 0, surfaceTag: 'railway_station' };
  }

  // 3. Enlarged Kunnummal Mountain (Spiral Road, Trekking Trail & Summit Village)
  const mtn = getKunnummalMountainElevationAt(x, z);
  if (mtn.onMountain) {
    return {
      y: mtn.y,
      slopeX: 0,
      surfaceTag: mtn.onSummitPlateau
        ? 'mountain_summit'
        : mtn.onSpiralRoad
        ? 'mountain_spiral'
        : mtn.onTrekPath
        ? 'mountain_trek'
        : 'mountain_slope',
    };
  }

  // 4. Cross-West Grade-Separated Overpass & Underpass — engage only when vertically continuous with currentY!
  if (Math.abs(z) <= 6.4) {
    const cw = getCrossWestElevation(x);
    if (Math.abs(cw.y) > 0.01 && Math.abs(cw.y - currentY) <= 1.85) {
      return { y: cw.y, slopeX: cw.slopeRad, surfaceTag: 'cross_west' };
    }
  }

  return { y: 0, slopeX: 0, surfaceTag: 'ground' };
}

/**
 * Helper to find if the player is standing near any Railway Station ATM-Style Ticket Kiosk.
 */
export function findNearbyRailwayTicketKiosk(
  x: number,
  z: number,
  maxDistM = 4.6
): StationPlatformZone | null {
  for (const st of STATION_PLATFORM_ZONES) {
    const d = Math.hypot(x - st.kioskX, z - st.kioskZ);
    if (d <= maxDistM) return st;
  }
  return null;
}

export const RAILWAY_STATION_IDS = RAILWAY_WORLD_SPEC.stations.map((s) => s.id);
