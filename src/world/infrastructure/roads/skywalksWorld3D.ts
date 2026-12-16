/**
 * Pedestrian Skywalks (ആകാശപാത) Across Busy Malabar Junctions
 *
 * Every Skywalk includes:
 *  - High overhead covered pedestrian deck (y = 6.8m, 4.0m wide) so buses, fire trucks & container trucks pass cleanly beneath
 *  - BOTH a real walkable 2-flight staircase (കോണിപ്പടി with mid-landing, visible risers/treads & handrails)
 *    AND a real walk-in lift (ലിഫ്റ്റ് with lit hollow cabin & animated pocket-retracting ground + upper doors) on BOTH sides!
 *  - Full walkable elevation & lift registry for `walkableElevation.ts` & `VehicleSimulationHost.tsx`!
 *  - ZERO center-road median supports or signboards! All towers sit cleanly outside road shoulders.
 */
import * as THREE from 'three';
import { drawCenteredCanvasText } from '../textures/flagTextures';
import { queryRoadSurface } from '../../../utils/mahalluLoopRoute';
import {
  type OrientedDeckRect,
  type OrientedStairFlight,
} from '../metro/metroSpecs';
import {
  registerPlacedSkywalks,
  type PlacedSkywalkLiftZone,
  type PlacedSkywalkWalkable,
} from './skywalkRegistry';

export {
  findNearbySkywalkLift,
  getPlacedSkywalkLifts,
  querySkywalkWalkableElevation,
  type PlacedSkywalkLiftZone,
} from './skywalkRegistry';

export interface SkywalkSpec {
  id: string;
  labelMl: string;
  x: number;
  z: number;
}

export const MALABAR_SKYWALKS: readonly SkywalkSpec[] = [
  { id: 'skywalk_officepadi', labelMl: 'ആകാശപാത · ഓഫീസ്പടി', x: 0, z: -42 },
  { id: 'skywalk_thazhathangadi', labelMl: 'ആകാശപാത · താഴത്തങ്ങാടി', x: 74, z: -6 },
  { id: 'skywalk_hospital_school', labelMl: 'ആകാശപാത · ആശുപത്രി ജംഗ്ഷൻ', x: -72, z: 48 },
] as const;

export interface SkywalksWorldBundle {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  update: (dt: number, playerX?: number, playerZ?: number) => void;
}

function createSkywalkSignTexture(labelMl: string, subtitleMl = 'ലിഫ്റ്റ് & കോണിപ്പടി · LIFT & STAIRS'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#5eead4';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 502, 118);
  drawCenteredCanvasText(ctx, labelMl, 22, 490, 50, {
    maxFontSize: 34,
    minFontSize: 16,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#ffffff',
  });
  drawCenteredCanvasText(ctx, subtitleMl, 22, 490, 96, {
    maxFontSize: 20,
    minFontSize: 10,
    fontWeight: '800',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: '#ccfbf1',
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.anisotropy = 2;
  return tex;
}

function createSmallBadgeTexture(textMl: string, bgHex: string, fgHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = fgHex;
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 500, 116);
  drawCenteredCanvasText(ctx, textMl, 24, 488, 66, {
    maxFontSize: 44,
    minFontSize: 20,
    fontWeight: '900',
    fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
    fillStyle: fgHex,
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.anisotropy = 2;
  return tex;
}

export function buildPedestrianSkywalks3D(): SkywalksWorldBundle {
  const root = new THREE.Group();
  const texturesToDispose: THREE.Texture[] = [];

  const placedSkywalkLiftRegistry: PlacedSkywalkLiftZone[] = [];
  const placedSkywalkWalkableRegistry: PlacedSkywalkWalkable[] = [];

  const animatedDoors: Array<{
    doorL: THREE.Mesh;
    doorR: THREE.Mesh;
    baseX: number;
    worldX: number;
    worldZ: number;
    openAmount: number;
  }> = [];

  const steelMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.35, metalness: 0.58 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72 });
  const stairStepMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
  const stairNosingMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.45 });
  const handrailMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.6 });
  const liftWallMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.55 });
  const liftCeilingLightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 0.85,
    roughness: 0.25,
  });
  const liftDoorMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.26, metalness: 0.72 });
  const liftPadMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 0.65,
    roughness: 0.32,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x99f6e4,
    roughness: 0.14,
    metalness: 0.16,
    transparent: true,
    opacity: 0.48,
  });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38 });

  const liftBadgeTex = createSmallBadgeTexture('ലിഫ്റ്റ് · LIFT', '#064e3b', '#6ee7b7');
  const stairBadgeTex = createSmallBadgeTexture('കോണിപ്പടി · STAIRS', '#1e3a8a', '#bae6fd');
  texturesToDispose.push(liftBadgeTex, stairBadgeTex);
  const liftBadgeMat = new THREE.MeshBasicMaterial({ map: liftBadgeTex });
  const stairBadgeMat = new THREE.MeshBasicMaterial({ map: stairBadgeTex });

  const DECK_Y = 6.8;
  const WALK_DECK_Y = DECK_Y + 0.22; // Top surface of bridge deck
  const MID_LANDING_Y = WALK_DECK_Y * 0.5;

  for (const sw of MALABAR_SKYWALKS) {
    const road = queryRoadSurface(sw.x, sw.z);
    const halfRoad = 6.6;
    const spanHalf = halfRoad + 4.4; // 11.0m: towers sit cleanly outside BOTH road shoulders & footpaths!
    const totalSpan = spanHalf * 2;
    const yaw = Math.atan2(road.sample.rx, road.sample.rz);
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const ox = road.sample.x;
    const oz = road.sample.z;

    const toWorld = (lx: number, lz: number) => ({
      wx: ox + lx * cosY + lz * sinY,
      wz: oz - lx * sinY + lz * cosY,
    });

    const group = new THREE.Group();
    group.position.set(ox, 0, oz);
    group.rotation.y = yaw;

    const walkableDecks: OrientedDeckRect[] = [];
    const stairFlights: OrientedStairFlight[] = [];

    // Spacious 4.0m wide overhead bridge deck (zero center pillar!)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.44, totalSpan + 2.8), deckMat);
    deck.position.set(0, DECK_Y, 0);
    deck.castShadow = true;
    group.add(deck);

    walkableDecks.push({
      originX: ox,
      originZ: oz,
      cosY,
      sinY,
      minLX: -2.05,
      maxLX: 2.05,
      minLZ: -(spanHalf + 1.6),
      maxLZ: spanHalf + 1.6,
      deckY: WALK_DECK_Y,
    });

    // Covered arched glass pedestrian canopy
    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.24, totalSpan + 2.8), roofMat);
    canopyRoof.position.y = DECK_Y + 3.05;
    group.add(canopyRoof);

    for (const sx of [-1.94, 1.94]) {
      const glassRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.35, totalSpan - 2.4), glassMat);
      glassRail.position.set(sx, DECK_Y + 1.48, 0);
      group.add(glassRail);

      const topBeam = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, totalSpan + 2.6), steelMat);
      topBeam.position.set(sx, DECK_Y + 2.84, 0);
      group.add(topBeam);
    }

    // Both end stations strictly outside road shoulders — EACH has a Walk-In Lift AND a Walkable 2-Flight Staircase!
    for (const side of [-1, 1] as const) {
      const tz = side * spanHalf;

      // ---- A) WALK-IN LIFT SHAFT (centered at localX = -1.65, localZ = tz + side * 2.1) ----
      const liftLX = -1.65;
      const liftLZ = tz + side * 2.15;
      const shaftW = 3.2;
      const shaftD = 3.1;

      // Upper lift shaft shell above ground entrance portal (3.2m .. DECK_Y)
      const midShaftH = DECK_Y - 3.2;
      const midShaft = new THREE.Mesh(new THREE.BoxGeometry(shaftW, midShaftH, shaftD), steelMat);
      midShaft.position.set(liftLX, 3.2 + midShaftH * 0.5, liftLZ);
      group.add(midShaft);

      // Top machine hood above upper doorway (DECK_Y + 3.05 .. DECK_Y + 4.1)
      const topHood = new THREE.Mesh(new THREE.BoxGeometry(shaftW + 0.2, 1.05, shaftD + 0.2), steelMat);
      topHood.position.set(liftLX, DECK_Y + 3.55, liftLZ);
      group.add(topHood);

      // Ground hollow walk-in lift cabin (facing outward along +side Z!)
      const gBack = new THREE.Mesh(new THREE.BoxGeometry(shaftW, 3.2, 0.28), steelMat);
      gBack.position.set(liftLX, 1.6, liftLZ - side * (shaftD * 0.5 - 0.14));
      group.add(gBack);
      for (const sx of [-1, 1]) {
        const gSide = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.2, shaftD), steelMat);
        gSide.position.set(liftLX + sx * (shaftW * 0.5 - 0.375), 1.6, liftLZ);
        group.add(gSide);
      }
      const gFloor = new THREE.Mesh(new THREE.BoxGeometry(shaftW - 0.6, 0.12, shaftD - 0.3), liftWallMat);
      gFloor.position.set(liftLX, 0.06, liftLZ);
      group.add(gFloor);
      const gCeil = new THREE.Mesh(new THREE.BoxGeometry(shaftW - 0.8, 0.1, shaftD - 0.5), liftCeilingLightMat);
      gCeil.position.set(liftLX, 3.12, liftLZ);
      group.add(gCeil);

      // Ground pocket-retracting lift doors (opening on outer side: liftLZ + side * shaftD*0.5)
      const gDoorZ = liftLZ + side * (shaftD * 0.5 - 0.08);
      const gDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.95, 0.1), liftDoorMat);
      gDoorL.position.set(liftLX - 0.44, 1.52, gDoorZ);
      group.add(gDoorL);
      const gDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.95, 0.1), liftDoorMat);
      gDoorR.position.set(liftLX + 0.44, 1.52, gDoorZ);
      group.add(gDoorR);

      // Ground emerald entry pad & Lift sign
      const gPad = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 1.5), liftPadMat);
      gPad.position.set(liftLX, 0.04, gDoorZ + side * 0.85);
      group.add(gPad);
      const gBadge = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.62), liftBadgeMat);
      gBadge.position.set(liftLX, 3.55, liftLZ + side * (shaftD * 0.5 + 0.06));
      gBadge.rotation.y = side > 0 ? 0 : Math.PI;
      group.add(gBadge);

      // Upper deck lift opening (facing INWARD toward the skywalk bridge!)
      const uBack = new THREE.Mesh(new THREE.BoxGeometry(shaftW, 3.1, 0.28), glassMat);
      uBack.position.set(liftLX, DECK_Y + 1.55, liftLZ + side * (shaftD * 0.5 - 0.14));
      group.add(uBack);
      for (const sx of [-1, 1]) {
        const uSide = new THREE.Mesh(new THREE.BoxGeometry(0.75, 3.1, shaftD), steelMat);
        uSide.position.set(liftLX + sx * (shaftW * 0.5 - 0.375), DECK_Y + 1.55, liftLZ);
        group.add(uSide);
      }
      const uDoorZ = liftLZ - side * (shaftD * 0.5 - 0.08);
      const uDoorL = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.9, 0.1), liftDoorMat);
      uDoorL.position.set(liftLX - 0.44, DECK_Y + 1.65, uDoorZ);
      group.add(uDoorL);
      const uDoorR = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.9, 0.1), liftDoorMat);
      uDoorR.position.set(liftLX + 0.44, DECK_Y + 1.65, uDoorZ);
      group.add(uDoorR);

      // Upper lobby landing slab joining lift + stair top seamlessly into bridge deck
      const upperLobby = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.44, 2.6), deckMat);
      upperLobby.position.set(0.35, DECK_Y, tz + side * 0.1);
      group.add(upperLobby);
      walkableDecks.push({
        originX: ox,
        originZ: oz,
        cosY,
        sinY,
        minLX: -3.35,
        maxLX: 4.05,
        minLZ: tz - 1.35,
        maxLZ: tz + 1.35,
        deckY: WALK_DECK_Y,
      });

      const groundDoorWorld = toWorld(liftLX, gDoorZ + side * 0.95);
      const upperDoorWorld = toWorld(liftLX, uDoorZ - side * 1.15);
      const upperSpawnWorld = toWorld(-0.4, tz - side * 0.9);
      const groundYaw = Math.atan2(-side * sinY, -side * cosY);
      const upperYaw = Math.atan2(-side * sinY, -side * cosY);

      placedSkywalkLiftRegistry.push({
        id: `${sw.id}_lift_${side > 0 ? 'pos' : 'neg'}`,
        skywalkId: sw.id,
        labelMl: sw.labelMl,
        doorX: groundDoorWorld.wx,
        doorZ: groundDoorWorld.wz,
        groundYaw,
        upperX: upperSpawnWorld.wx,
        upperY: WALK_DECK_Y,
        upperZ: upperSpawnWorld.wz,
        upperYaw,
        upperDoorX: upperDoorWorld.wx,
        upperDoorZ: upperDoorWorld.wz,
      });

      animatedDoors.push(
        { doorL: gDoorL, doorR: gDoorR, baseX: liftLX, worldX: groundDoorWorld.wx, worldZ: groundDoorWorld.wz, openAmount: 0 },
        { doorL: uDoorL, doorR: uDoorR, baseX: liftLX, worldX: upperDoorWorld.wx, worldZ: upperDoorWorld.wz, openAmount: 0 }
      );

      // ---- B) WALKABLE 2-FLIGHT SWITCHBACK STAIRCASE (കോണിപ്പടി) BESIDE LIFT ----
      // Located at localX = +0.6..+4.2, localZ extending cleanly AWAY from road (tz + side*0.8 .. tz + side*7.6)!
      const stairZNear = tz + side * 0.9;   // Top of Flight 2 (meets upper lobby at WALK_DECK_Y)
      const stairZMid = tz + side * 6.4;    // Mid-landing (at MID_LANDING_Y)
      const flight1X = 3.15;                // Outer flight: Ground (stairZNear) -> Mid-Landing (stairZMid)
      const flight2X = 1.15;                // Inner flight: Mid-Landing (stairZMid) -> Upper Deck (stairZNear)
      const flightW = 1.85;
      const stepsPerFlight = 12;

      // Support posts under mid-landing
      for (const px of [0.35, 3.95]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, MID_LANDING_Y, 8), steelMat);
        post.position.set(px, MID_LANDING_Y * 0.5, stairZMid + side * 0.9);
        group.add(post);
      }

      // Mid-landing platform slab + safety back rail
      const midSlab = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.34, 2.1), deckMat);
      midSlab.position.set(2.15, MID_LANDING_Y - 0.17, stairZMid + side * 0.95);
      group.add(midSlab);
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(4.0, 1.05, 0.1), glassMat);
      midRail.position.set(2.15, MID_LANDING_Y + 0.52, stairZMid + side * 1.96);
      group.add(midRail);

      const midMinZ = Math.min(stairZMid - side * 0.1, stairZMid + side * 2.05);
      const midMaxZ = Math.max(stairZMid - side * 0.1, stairZMid + side * 2.05);
      walkableDecks.push({
        originX: ox,
        originZ: oz,
        cosY,
        sinY,
        minLX: 0.15,
        maxLX: 4.15,
        minLZ: midMinZ,
        maxLZ: midMaxZ,
        deckY: MID_LANDING_Y,
      });

      // Build visual risers/treads + handrails for Flight 1 (Ground -> Mid) & Flight 2 (Mid -> Upper)
      const buildFlightSteps = (
        centerX: number,
        zStart: number,
        zEnd: number,
        yStart: number,
        yEnd: number
      ) => {
        const stepRun = (zEnd - zStart) / stepsPerFlight;
        const stepRise = (yEnd - yStart) / stepsPerFlight;
        const sharedTreadGeo = new THREE.BoxGeometry(
          flightW,
          Math.max(0.24, Math.abs(stepRise) + 0.08),
          Math.abs(stepRun) + 0.08
        );
        const sharedNosingGeo = new THREE.BoxGeometry(flightW + 0.02, 0.05, 0.08);
        for (let k = 0; k < stepsPerFlight; k++) {
          const sy = yStart + (k + 0.5) * stepRise;
          const sz = zStart + (k + 0.5) * stepRun;
          const tread = new THREE.Mesh(sharedTreadGeo, stairStepMat);
          tread.position.set(centerX, sy, sz);
          group.add(tread);
          const nosing = new THREE.Mesh(sharedNosingGeo, stairNosingMat);
          nosing.position.set(centerX, yStart + (k + 1) * stepRise + 0.01, zStart + k * stepRun);
          group.add(nosing);
        }
        // Sloped side stringers / handrails
        const spanZ = zEnd - zStart;
        const spanY = yEnd - yStart;
        const hyp = Math.hypot(spanZ, spanY);
        const pitch = Math.atan2(spanY, Math.abs(spanZ)) * (spanZ >= 0 ? -1 : 1);
        for (const railSide of [-flightW * 0.48, flightW * 0.48]) {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, hyp), handrailMat);
          rail.position.set(centerX + railSide, (yStart + yEnd) * 0.5 + 0.95, (zStart + zEnd) * 0.5);
          rail.rotation.x = pitch;
          group.add(rail);
        }

        stairFlights.push({
          originX: ox,
          originZ: oz,
          cosY,
          sinY,
          minLX: centerX - flightW * 0.56,
          maxLX: centerX + flightW * 0.56,
          minLZ: Math.min(zStart, zEnd) - 0.35,
          maxLZ: Math.max(zStart, zEnd) + 0.35,
          axis: 'z',
          startCoord: zStart,
          endCoord: zEnd,
          yStart,
          yEnd,
        });
      };

      // Flight 1: Ground (y=0 at stairZNear) -> Mid-Landing (y=MID_LANDING_Y at stairZMid)
      buildFlightSteps(flight1X, stairZNear, stairZMid, 0, MID_LANDING_Y);
      // Flight 2: Mid-Landing (y=MID_LANDING_Y at stairZMid) -> Upper Deck (y=WALK_DECK_Y at stairZNear)
      buildFlightSteps(flight2X, stairZMid, stairZNear, MID_LANDING_Y, WALK_DECK_Y);

      // Ground stair entry arch & "കോണിപ്പടി · STAIRS" sign
      const stairArch = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.24, 0.24), steelMat);
      stairArch.position.set(flight1X, 2.75, stairZNear - side * 0.15);
      group.add(stairArch);
      const sBadge = new THREE.Mesh(new THREE.PlaneGeometry(2.35, 0.56), stairBadgeMat);
      sBadge.position.set(flight1X, 3.18, stairZNear - side * 0.24);
      sBadge.rotation.y = side > 0 ? Math.PI : 0;
      group.add(sBadge);

      // Dedicated Ground Entrance Gate (ഗേറ്റ്) & Paved Entry Plaza framing both Lift & Staircase!
      const gatePlazaZ = gDoorZ + side * 2.1;
      const plazaFloor = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.1, 4.4), deckMat);
      plazaFloor.position.set(0.75, 0.04, gatePlazaZ - side * 0.6);
      group.add(plazaFloor);
      for (const gx of [-3.05, 4.55]) {
        const gPillar = new THREE.Mesh(new THREE.BoxGeometry(0.46, 2.85, 0.46), steelMat);
        gPillar.position.set(gx, 1.425, gatePlazaZ + side * 1.15);
        group.add(gPillar);
        const gCap = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, 0.62), stairNosingMat);
        gCap.position.set(gx, 2.92, gatePlazaZ + side * 1.15);
        group.add(gCap);
      }
      // Open overhead Skywalk Entrance Gate header lintel (high 3.0m clearance, unobstructed walk-in!)
      const gateHeader = new THREE.Mesh(new THREE.BoxGeometry(8.1, 0.34, 0.42), roofMat);
      gateHeader.position.set(0.75, 2.95, gatePlazaZ + side * 1.15);
      group.add(gateHeader);
    }

    // Raised Pedestrian Footpaths (ഫുട്പാത്ത്) + Yellow Tactile Guide Strips along the full Skywalk Bridge Deck!
    for (const fx of [-1.52, 1.52]) {
      const sidePath = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, totalSpan + 2.6), stairStepMat);
      sidePath.position.set(fx, WALK_DECK_Y + 0.03, 0);
      group.add(sidePath);
      const tactile = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, totalSpan + 2.4), stairNosingMat);
      tactile.position.set(fx * 0.72, WALK_DECK_Y + 0.035, 0);
      group.add(tactile);
    }

    placedSkywalkWalkableRegistry.push({
      id: sw.id,
      walkableDecks,
      stairFlights,
    });

    // Crisp Horizontal Malayalam "ആകാശപാത" Fascia Sign mounted cleanly along the upper canopy beam (never clipped!)
    const signTex = createSkywalkSignTexture(sw.labelMl);
    texturesToDispose.push(signTex);
    const signMat = new THREE.MeshBasicMaterial({ map: signTex });
    for (const faceSign of [-1, 1] as const) {
      const signBacking = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.48, 8.8), steelMat);
      signBacking.position.set(faceSign * 2.24, DECK_Y + 3.42, 0);
      group.add(signBacking);
      const fascia = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 1.34), signMat);
      fascia.position.set(faceSign * 2.35, DECK_Y + 3.42, 0);
      fascia.rotation.y = faceSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      group.add(fascia);
    }

    root.add(group);
  }

  registerPlacedSkywalks(placedSkywalkLiftRegistry, placedSkywalkWalkableRegistry);

  const update = (dt: number, playerX?: number, playerZ?: number) => {
    if (playerX === undefined || playerZ === undefined) return;
    const stepDt = Math.min(0.08, Math.max(0.001, dt));
    for (let i = 0; i < animatedDoors.length; i++) {
      const d = animatedDoors[i];
      const dist = Math.hypot(playerX - d.worldX, playerZ - d.worldZ);
      const targetOpen = dist < 5.8 ? 1.0 : 0.0;
      d.openAmount = THREE.MathUtils.damp(d.openAmount, targetOpen, 7.0, stepDt);
      const vis = Math.max(0.05, 1 - d.openAmount * 0.94);
      const halfW = 0.44 * vis;
      d.doorL.scale.x = vis;
      d.doorR.scale.x = vis;
      d.doorL.position.x = d.baseX - 0.88 + halfW;
      d.doorR.position.x = d.baseX + 0.88 - halfW;
    }
  };

  return { root, texturesToDispose, update };
}
