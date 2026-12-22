/**
 * Modular 3D World Extension:
 *  1. Expanded Unobstructed North International Airport:
 *     - Main Access Road from city -> Grade-Separated NH-66 Overpass -> Diplomatic Security Gate (animated boom barriers + CCTV)
 *     - Main Terminal Building (ARRIVALS · DEPARTURES · DOMESTIC) with Walkable Interior Check-In Counters & Rear Airside Doors
 *     - Perimeter Security Wall cleanly connecting to Terminal ends + Airside Service Gate (OPEN in Free Roam, gated in Career!)
 *     - Airside Rescue Helipad (36m clear NORTH of security wall — ZERO wall collision!)
 *     - Dedicated Aviation Fuel Depot (AvGas / Jet-A1 Tanks, Bowser Truck & Glowing Refuel Pad inside Airport!)
 *     - 4 Simultaneous Dynamic AI Airplanes on 4 DISTINCT Gates with Smooth Analytical-Tangent Spline Animation (ZERO yaw snaps!)
 *  2. Scenic Mixed Straight + Curved Twin-Track Railway Network & Walk-Through Stations:
 *     - Uniform arc-length Catmull-Rom closed loop with long straight corridors + smooth sweeping turns (55m+ clear of all buildings!)
 *     - Walk-Through Railway Stations A & B: Road Access -> Car Parking -> Open Entrance -> Walkable Ticket Concourse -> Open Platform Exit -> Raised Trackside Platform!
 *     - Dedicated Steel Arch Railway River Bridges where South Straight crosses West River & East Canal!
 *     - Isolated NW Hollow Arch Tunnel (150m clear of Auditorium & 100m clear of Airport)
 *     - Separate Cargo & Oil Fuel Yard + Live Passenger & Goods Oil Tanker Trains!
 */

import * as THREE from 'three';
import { drawCenteredCanvasText } from '../../infrastructure/textures/flagTextures';
import {
  AIRPORT_SECURITY_WALL_SPEC,
  AIRPORT_WORLD_SPEC,
  CITY_CONNECTOR_ROADS,
  minDistanceToAnyRoad,
  RAILWAY_HIGH_BRIDGES,
  RAILWAY_LOOP_SAMPLES,
  RAILWAY_TOTAL_LENGTH_M,
  RAILWAY_WORLD_SPEC,
  sampleRailwayLoop,
  sampleRailwayOffset,
  type RailwayStationSpec,
} from '../../../utils/mahalluLoopRoute';
import { isNavigableWaterAt } from '../../infrastructure/waterways';
import {
  buildAirportGroundVehicle,
  buildCommercialAirliner,
  buildGoodsTrainUnit,
  buildLightweightParkedCarMesh,
  buildPassengerTrainUnit,
  buildVandeBharatTrainUnit,
  createOneWayBlackGlassMaterial,
} from '../../../utils/cityVehicleModels3D';
import { buildAirportCheckInInterior3D } from './interior_checkin';
import {
  AL_BAYAN_OVERBRIDGE_SPEC,
  KUNNUMMAL_MOUNTAIN_SPEC,
  KUNNUMMAL_SPIRAL_SAMPLES,
  STATION_PLATFORM_ZONES,
  getAlBayanOverbridgeElevationAt,
} from '../../infrastructure/elevation/walkableElevation';

export interface LivePassengerTrainSnapshot {
  x: number;
  y: number;
  z: number;
  headingRad: number;
  trackU?: number;
  dockedStation: RailwayStationSpec | null;
  nextStation: RailwayStationSpec;
  speedMps: number;
  etaStationASec?: number;
  etaStationBSec?: number;
  approachingStationHorn?: boolean;
}

export interface TrainDriverControlInput {
  enabled: boolean;
  trainType: 'passenger' | 'goods';
  throttle: number; // 0..1
  braking: boolean;
}

export interface AirportAndRailwayBundle {
  root: THREE.Group;
  texturesToDispose: THREE.Texture[];
  terminalInteriorGroup: THREE.Group;
  terminalExteriorVeil: THREE.Mesh;
  terminalDoorLeft: THREE.Mesh;
  terminalDoorRight: THREE.Mesh;
  securityBoomLeft: THREE.Group;
  securityBoomRight: THREE.Group;
  update: (params: {
    visualElapsed: number;
    rawDt: number;
    playerX: number;
    playerZ: number;
    onFootMode: boolean;
    freeRoam?: boolean;
    trainSnapshotOut?: LivePassengerTrainSnapshot;
    trainDriverControl?: TrainDriverControlInput;
  }) => void;
}

function makeSignTexture(
  title: string,
  subtitle: string,
  bgHex: string,
  accentHex: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 7;
    ctx.strokeRect(5, 5, 502, 118);
    drawCenteredCanvasText(ctx, title, 22, 490, subtitle ? 48 : 64, {
      maxFontSize: 36,
      minFontSize: 15,
      fontWeight: '900',
      fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
      fillStyle: '#ffffff',
    });
    if (subtitle) {
      drawCenteredCanvasText(ctx, subtitle, 22, 490, 94, {
        maxFontSize: 20,
        minFontSize: 10,
        fontWeight: '800',
        fontFamily: '"Noto Sans Malayalam", system-ui, sans-serif',
        fillStyle: accentHex,
      });
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  tex.anisotropy = 2;
  return tex;
}

function dampAngle(current: number, target: number, lambda: number, dt: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * (1 - Math.exp(-lambda * dt));
}

interface PlaneKeyframe {
  u: number;
  x: number;
  y: number;
  z: number;
  pitch?: number;
  roll?: number;
  reverse?: boolean;
  parkedYaw?: number;
}

function sampleSmoothPlaneRoute(
  keys: readonly PlaneKeyframe[],
  u: number
): { x: number; y: number; z: number; yaw: number; pitch: number; roll: number; reverse: boolean } {
  let seg = 0;
  for (let i = 0; i < keys.length - 1; i++) {
    if (u >= keys[i].u && u <= keys[i + 1].u) {
      seg = i;
      break;
    }
  }
  const k0 = keys[Math.max(0, seg - 1)];
  const k1 = keys[seg];
  const k2 = keys[Math.min(keys.length - 1, seg + 1)];
  const k3 = keys[Math.min(keys.length - 1, seg + 2)];
  const span = Math.max(1e-5, k2.u - k1.u);
  const rawT = Math.max(0, Math.min(1, (u - k1.u) / span));
  // Smoothstep blend inside stationary/parked segments, Catmull-Rom across curved ground/flight segments
  const isParked = Math.hypot(k2.x - k1.x, k2.z - k1.z) < 0.5 && Math.abs(k2.y - k1.y) < 0.5;
  if (isParked) {
    return {
      x: k1.x,
      y: k1.y,
      z: k1.z,
      yaw: k1.parkedYaw ?? 0,
      pitch: 0,
      roll: 0,
      reverse: false,
    };
  }

  const evalCatmull = (p0: number, p1: number, p2: number, p3: number, t: number) => {
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      0.5 *
      (2 * p1 +
        (-p0 + p2) * t +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
    );
  };
  const evalCatmullDeriv = (p0: number, p1: number, p2: number, p3: number, t: number) => {
    const t2 = t * t;
    return (
      0.5 *
      ((-p0 + p2) +
        2 * (2 * p0 - 5 * p1 + 4 * p2 - p3) * t +
        3 * (-p0 + 3 * p1 - 3 * p2 + p3) * t2)
    );
  };

  // Use linear tangent during straight pushback so plane reverses smoothly without loop overshoot
  const useLinear = Boolean(k1.reverse || k2.reverse);
  const x = useLinear ? THREE.MathUtils.lerp(k1.x, k2.x, rawT) : evalCatmull(k0.x, k1.x, k2.x, k3.x, rawT);
  const y = THREE.MathUtils.lerp(k1.y, k2.y, rawT * rawT * (3 - 2 * rawT));
  const z = useLinear ? THREE.MathUtils.lerp(k1.z, k2.z, rawT) : evalCatmull(k0.z, k1.z, k2.z, k3.z, rawT);

  const dx = useLinear ? k2.x - k1.x : evalCatmullDeriv(k0.x, k1.x, k2.x, k3.x, rawT);
  const dz = useLinear ? k2.z - k1.z : evalCatmullDeriv(k0.z, k1.z, k2.z, k3.z, rawT);

  let yaw = Math.atan2(dx, dz);
  if (k1.reverse) {
    // Straight coaxial front-nose pushback first (0..0.62 -> yaw strictly 0), then smooth aligned turn onto taxiway!
    if (rawT <= 0.62) {
      yaw = 0;
    } else {
      const turnT = (rawT - 0.62) / 0.38;
      const smoothTurn = turnT * turnT * (3 - 2 * turnT);
      yaw = THREE.MathUtils.lerp(0, -Math.PI * 0.5, smoothTurn);
    }
  }
  // Keep grounded taxiing/pushback strictly level (zero sideways roll or nose tilt clipping!)
  const grounded = y < 0.6;
  const pitch = grounded ? 0 : THREE.MathUtils.lerp(k1.pitch ?? 0, k2.pitch ?? 0, rawT);
  const roll = grounded ? 0 : THREE.MathUtils.lerp(k1.roll ?? 0, k2.roll ?? 0, rawT);

  return { x, y, z, yaw, pitch, roll, reverse: Boolean(k1.reverse) };
}

export function buildAirportAndRailwayWorld(scene: THREE.Scene): AirportAndRailwayBundle {
  const root = new THREE.Group();
  const texturesToDispose: THREE.Texture[] = [];

  const asphaltMat = new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.86 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.78 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.32, metalness: 0.78 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.55 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 });
  const emeraldMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.35 });
  const terminalGlassMat = createOneWayBlackGlassMaterial();

  /* ==========================================================================
   * 1. EXPANDED UNOBSTRUCTED NORTH AIRPORT COMPLEX + AIRSIDE HELIPAD & AVIATION FUEL DEPOT
   * ======================================================================== */
  const A = AIRPORT_WORLD_SPEC;
  const SW = AIRPORT_SECURITY_WALL_SPEC;
  const airportRoot = new THREE.Group();

  // Vast concrete tarmac pad for terminal, parking, taxiway, helipad, aviation fuel bay & runway
  const tarmacPad = new THREE.Mesh(new THREE.BoxGeometry(384, 0.14, 198), concreteMat);
  tarmacPad.position.set(A.centerX + 4, 0.03, A.centerZ - 4);
  tarmacPad.receiveShadow = true;
  airportRoot.add(tarmacPad);

  // Main Access Road from City North Roundabout straight through Railway Crossing & Security Gate to Terminal Forecourt
  const roadLen = Math.abs(A.accessRoadEndZ - A.accessRoadStartZ) + 22;
  const accessRoad = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.14, roadLen), asphaltMat);
  accessRoad.position.set(A.accessRoadX, 0.05, (A.accessRoadStartZ + A.accessRoadEndZ) * 0.5 - 4);
  accessRoad.receiveShadow = true;
  airportRoot.add(accessRoad);

  // Connecting forecourt boulevard across terminal front & parking lot
  const forecourtRoad = new THREE.Mesh(new THREE.BoxGeometry(176, 0.14, 15), asphaltMat);
  forecourtRoad.position.set(A.terminalX - 4, 0.06, A.terminalZ + 22);
  airportRoot.add(forecourtRoad);

  // Yellow center dashes along landscaped Airport Approach Boulevard (ZERO railway crossing!)
  for (let z = A.accessRoadEndZ; z <= A.accessRoadStartZ; z += 7.5) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 3.6), yellowMat);
    dash.position.set(A.accessRoadX, 0.13, z);
    airportRoot.add(dash);
  }

  // ---- GRAND AIRPORT ENTRANCE ARCH / GATE + LUSH LANDSCAPED BOULEVARD GARDENS (ZERO RAILWAY TRACKS!) ----
  const archGroup = new THREE.Group();
  archGroup.position.set(A.accessRoadX, 0, A.entranceArchZ);
  const sandstoneMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.62 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.28, metalness: 0.72 });
  for (const px of [-9.4, 9.4]) {
    const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.4, 3.2), sandstoneMat);
    basePlinth.position.set(px, 0.7, 0);
    basePlinth.castShadow = true;
    archGroup.add(basePlinth);
    const col = new THREE.Mesh(new THREE.BoxGeometry(1.9, 8.2, 2.2), whiteMat);
    col.position.set(px, 5.1, 0);
    col.castShadow = true;
    archGroup.add(col);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.75, 2.8), emeraldMat);
    cap.position.set(px, 9.5, 0);
    archGroup.add(cap);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), goldTrimMat);
    finial.position.set(px, 10.35, 0);
    archGroup.add(finial);
  }
  // Sweeping high-clearance arch beam (8.2m headroom for trucks/cranes/buses)
  const archSpan = new THREE.Mesh(new THREE.BoxGeometry(21.6, 1.65, 2.6), emeraldMat);
  archSpan.position.set(0, 8.85, 0);
  archSpan.castShadow = true;
  archGroup.add(archSpan);
  const archCrown = new THREE.Mesh(
    new THREE.TorusGeometry(9.4, 0.34, 8, 28, Math.PI),
    goldTrimMat
  );
  archCrown.position.set(0, 8.8, 0);
  archCrown.scale.set(1, 0.32, 1);
  archGroup.add(archCrown);
  const archSignTex = makeSignTexture(
    'മലബാർ അന്താരാഷ്ട്ര വിമാനത്താവളം',
    'MALABAR INTERNATIONAL AIRPORT · WELCOME',
    '#064e3b',
    '#fde047'
  );
  texturesToDispose.push(archSignTex);
  const archSignMat = new THREE.MeshStandardMaterial({ map: archSignTex, roughness: 0.28 });
  const archSignFront = new THREE.Mesh(new THREE.BoxGeometry(16.8, 1.85, 0.24), archSignMat);
  archSignFront.position.set(0, 8.9, 1.38);
  archGroup.add(archSignFront);
  const archSignBack = archSignFront.clone();
  archSignBack.position.z = -1.38;
  archSignBack.rotation.y = Math.PI;
  archGroup.add(archSignBack);
  airportRoot.add(archGroup);

  // Lush Landscaped Gardens, Flowerbeds, Ornamental Hedges & Flowering Avenue Trees flanking Airport Approach!
  const gardenLawnMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88 });
  const hedgeMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.84 });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 });
  const flowerMats = [
    new THREE.MeshStandardMaterial({ color: 0xf43f5e, roughness: 0.65 }),
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 }),
    new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.65 }),
    new THREE.MeshStandardMaterial({ color: 0xe879f9, roughness: 0.65 }),
  ];

  const gardenBedGeo = new THREE.BoxGeometry(2.6, 0.35, 5.2);
  const gardenTrunkGeo = new THREE.CylinderGeometry(0.22, 0.32, 3.8, 7);
  const gardenCrownGeo = new THREE.DodecahedronGeometry(2.35, 1);
  const gardenBlossomGeo = new THREE.SphereGeometry(0.75, 8, 6);

  for (const side of [-1, 1] as const) {
    const stripX = A.accessRoadX + side * 12.2;
    const gardenStrip = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 168), gardenLawnMat);
    gardenStrip.position.set(stripX, 0.11, -220);
    gardenStrip.receiveShadow = true;
    airportRoot.add(gardenStrip);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.34, 168), whiteMat);
    curb.position.set(A.accessRoadX + side * 8.4, 0.17, -220);
    airportRoot.add(curb);
    const hedge = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.95, 164), hedgeMat);
    hedge.position.set(A.accessRoadX + side * 9.5, 0.56, -220);
    airportRoot.add(hedge);

    let fIdx = 0;
    for (let z = -142; z >= -298; z -= 13) {
      if (Math.abs(z - A.entranceArchZ) < 7 || Math.abs(z - A.securityGateZ) < 8) continue;
      // Colorful flowerbed cluster
      const bed = new THREE.Mesh(
        gardenBedGeo,
        flowerMats[fIdx % flowerMats.length]
      );
      bed.position.set(A.accessRoadX + side * 12.0, 0.36, z);
      airportRoot.add(bed);
      // Avenue flowering tree
      const treeX = A.accessRoadX + side * 14.4;
      const trunk = new THREE.Mesh(gardenTrunkGeo, trunkMat);
      trunk.position.set(treeX, 2.0, z);
      trunk.castShadow = true;
      airportRoot.add(trunk);
      const crown = new THREE.Mesh(gardenCrownGeo, canopyMat);
      crown.position.set(treeX, 4.7, z);
      crown.castShadow = true;
      airportRoot.add(crown);
      const blossomAccent = new THREE.Mesh(
        gardenBlossomGeo,
        flowerMats[(fIdx + 1) % flowerMats.length]
      );
      blossomAccent.position.set(treeX - side * 0.9, 4.9, z + 0.6);
      airportRoot.add(blossomAccent);
      fIdx++;
    }
  }

  // ---- SEAMLESS 3D CONNECTOR ROADS (Station East, Station South + Auto River Bridges, Shipyard Harbor, Backwater Kayal, Cargo Spur) ----
  const connectorRoadGroup = new THREE.Group();
  const sharedRoadDashGeo = new THREE.BoxGeometry(0.24, 0.03, 3.0);
  const sharedBridgePierGeo = new THREE.CylinderGeometry(0.46, 0.56, 3.6, 10);
  for (const road of CITY_CONNECTOR_ROADS) {
    if (road.id === 'airport_boulevard') continue; // already rendered with grand landscaped boulevard above
    const pts = road.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 1) continue;
      const midX = (a.x + b.x) * 0.5;
      const midZ = (a.z + b.z) * 0.5;
      const yaw = Math.atan2(dx, dz);
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(road.halfWidth * 2, 0.14, segLen + road.halfWidth * 0.8),
        asphaltMat
      );
      seg.position.set(midX, 0.055, midZ);
      seg.rotation.y = yaw;
      seg.receiveShadow = true;
      connectorRoadGroup.add(seg);

      // Dashed yellow road centerline
      const dashCount = Math.max(1, Math.floor(segLen / 8.5));
      for (let d = 0; d < dashCount; d++) {
        const u = (d + 0.5) / dashCount;
        const dash = new THREE.Mesh(sharedRoadDashGeo, yellowMat);
        dash.position.set(a.x + dx * u, 0.135, a.z + dz * u);
        dash.rotation.y = yaw;
        connectorRoadGroup.add(dash);
      }
    }
    // Auto-detect ALL water-channel crossings along this connector road and build real raised concrete bridges!
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 4) continue;
      const yaw = Math.atan2(dx, dz);
      const stepN = Math.max(8, Math.ceil(segLen / 3.0));
      let inSpan = false;
      let spanStart = 0;
      const flushBridgeSpan = (tStart: number, tEnd: number) => {
        const s0 = Math.max(0, tStart - 5.5 / segLen);
        const s1 = Math.min(1, tEnd + 5.5 / segLen);
        const spanM = (s1 - s0) * segLen;
        if (spanM < 6) return;
        const cx = a.x + dx * ((s0 + s1) * 0.5);
        const cz = a.z + dz * ((s0 + s1) * 0.5);
        const deckW = road.halfWidth * 2 + 2.2;
        const deckY = 1.65;

        // Flat concrete road bridge deck
        const deck = new THREE.Mesh(new THREE.BoxGeometry(deckW, 0.58, spanM), concreteMat);
        deck.position.set(cx, deckY - 0.29, cz);
        deck.rotation.y = yaw;
        deck.receiveShadow = true;
        deck.castShadow = false;
        connectorRoadGroup.add(deck);

        // Dark asphalt road surface on bridge deck
        const topAsphalt = new THREE.Mesh(new THREE.BoxGeometry(road.halfWidth * 2, 0.08, spanM), asphaltMat);
        topAsphalt.position.set(cx, deckY + 0.04, cz);
        topAsphalt.rotation.y = yaw;
        topAsphalt.receiveShadow = true;
        connectorRoadGroup.add(topAsphalt);

        // Dashed yellow centerline along bridge deck
        const bDashN = Math.max(1, Math.floor(spanM / 7.5));
        for (let bd = 0; bd < bDashN; bd++) {
          const bt = s0 + ((bd + 0.5) / bDashN) * (s1 - s0);
          const dash = new THREE.Mesh(sharedRoadDashGeo, yellowMat);
          dash.position.set(a.x + dx * bt, deckY + 0.095, a.z + dz * bt);
          dash.rotation.y = yaw;
          connectorRoadGroup.add(dash);
        }

        // Raised concrete parapet curbs + steel safety handrails on both sides
        const nx = dz / segLen;
        const nz = -dx / segLen;
        for (const side of [-1, 1] as const) {
          const px = cx + nx * side * (road.halfWidth + 0.65);
          const pz = cz + nz * side * (road.halfWidth + 0.65);
          const curb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, spanM), concreteMat);
          curb.position.set(px, deckY + 0.36, pz);
          curb.rotation.y = yaw;
          connectorRoadGroup.add(curb);

          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, spanM), steelMat);
          rail.position.set(px, deckY + 1.12, pz);
          rail.rotation.y = yaw;
          connectorRoadGroup.add(rail);
        }

        // Cylindrical concrete bridge piers supporting the span cleanly above the river bed
        const pierN = Math.max(2, Math.floor(spanM / 14) + 1);
        for (let pi = 0; pi < pierN; pi++) {
          const pt = s0 + (pi / Math.max(1, pierN - 1)) * (s1 - s0);
          const pbx = a.x + dx * pt;
          const pbz = a.z + dz * pt;
          const cap = new THREE.Mesh(new THREE.BoxGeometry(deckW - 0.8, 0.48, 1.35), concreteMat);
          cap.position.set(pbx, deckY - 0.72, pbz);
          cap.rotation.y = yaw;
          connectorRoadGroup.add(cap);
          for (const side of [-1, 1] as const) {
            const pier = new THREE.Mesh(sharedBridgePierGeo, concreteMat);
            pier.position.set(
              pbx + nx * side * (road.halfWidth * 0.65),
              deckY - 2.6,
              pbz + nz * side * (road.halfWidth * 0.65)
            );
            connectorRoadGroup.add(pier);
          }
        }

        // Smooth sloped concrete approach ramps at both ends connecting road y=0 <-> bridge deck y=1.65
        const rampLen = 11.5;
        const rampAngle = Math.atan2(deckY, rampLen);
        const rampHyp = Math.hypot(rampLen, deckY);
        for (const endDir of [-1, 1] as const) {
          const anchorT = endDir < 0 ? s0 : s1;
          const rx = a.x + dx * anchorT + (dx / segLen) * (endDir * rampLen * 0.5);
          const rz = a.z + dz * anchorT + (dz / segLen) * (endDir * rampLen * 0.5);
          const rampGrp = new THREE.Group();
          rampGrp.position.set(rx, deckY * 0.5, rz);
          rampGrp.rotation.y = yaw;
          const rampSlab = new THREE.Mesh(new THREE.BoxGeometry(deckW - 0.4, 0.45, rampHyp), concreteMat);
          rampSlab.rotation.x = endDir * rampAngle;
          rampGrp.add(rampSlab);
          const rampAsphalt = new THREE.Mesh(new THREE.BoxGeometry(road.halfWidth * 2, 0.08, rampHyp), asphaltMat);
          rampAsphalt.position.y = 0.24;
          rampAsphalt.rotation.x = endDir * rampAngle;
          rampGrp.add(rampAsphalt);
          connectorRoadGroup.add(rampGrp);
        }
      };

      for (let s = 0; s <= stepN; s++) {
        const t = s / stepN;
        const inWater = isNavigableWaterAt(a.x + dx * t, a.z + dz * t, 0);
        if (inWater && !inSpan) {
          inSpan = true;
          spanStart = t;
        } else if (!inWater && inSpan) {
          inSpan = false;
          flushBridgeSpan(spanStart, t);
        }
      }
      if (inSpan) {
        flushBridgeSpan(spanStart, 1);
      }
    }
  }
  root.add(connectorRoadGroup);

  // ---- AIR CARGO TERMINAL & LOADING BAY (Dedicated Container Truck & Fuel Tanker Logistics Hub) ----
  const cargoTerminalGrp = new THREE.Group();
  cargoTerminalGrp.position.set(A.cargoTerminalX, 0, A.cargoTerminalZ);
  const cargoHall = new THREE.Mesh(new THREE.BoxGeometry(34, 9.5, 18), concreteMat);
  cargoHall.position.set(0, 4.75, 0);
  cargoHall.castShadow = true;
  cargoHall.receiveShadow = true;
  cargoTerminalGrp.add(cargoHall);
  const cargoRoof = new THREE.Mesh(new THREE.BoxGeometry(36.5, 0.8, 21), darkMetalMat);
  cargoRoof.position.set(0, 9.85, 1.0);
  cargoTerminalGrp.add(cargoRoof);
  const cargoStripe = new THREE.Mesh(new THREE.BoxGeometry(34.4, 1.2, 18.4), yellowMat);
  cargoStripe.position.set(0, 8.2, 0);
  cargoTerminalGrp.add(cargoStripe);
  for (let bay = -1; bay <= 1; bay++) {
    const shutter = new THREE.Mesh(new THREE.BoxGeometry(6.8, 4.8, 0.35), steelMat);
    shutter.position.set(bay * 10.2, 2.5, 9.12);
    cargoTerminalGrp.add(shutter);
    const dockPad = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.9, 2.2), darkMetalMat);
    dockPad.position.set(bay * 10.2, 0.45, 10.2);
    cargoTerminalGrp.add(dockPad);
  }
  const cargoSignTex = makeSignTexture('എയർ കാർഗോ ടെർമിനൽ', 'ചരക്ക് നീക്ക & വിമാന ഇന്ധന കേന്ദ്രം', '#1e3a8a', '#fde047');
  texturesToDispose.push(cargoSignTex);
  const cargoSign = new THREE.Mesh(
    new THREE.BoxGeometry(22, 2.2, 0.22),
    new THREE.MeshStandardMaterial({ map: cargoSignTex, roughness: 0.3 })
  );
  cargoSign.position.set(0, 7.6, 9.35);
  cargoTerminalGrp.add(cargoSign);
  // Stacked air-freight ULDs & cargo pallets outside loading bay
  const uldColors = [0x0284c7, 0xf59e0b, 0x059669, 0xdc2626];
  const uldGeo = new THREE.BoxGeometry(3.2, 2.3, 2.5);
  for (let u = 0; u < 4; u++) {
    const uld = new THREE.Mesh(
      uldGeo,
      new THREE.MeshStandardMaterial({ color: uldColors[u], roughness: 0.55 })
    );
    uld.position.set(-22 + u * 3.8, 1.25, 12.5);
    uld.castShadow = true;
    cargoTerminalGrp.add(uld);
  }
  airportRoot.add(cargoTerminalGrp);

  // Animated Airport Cargo Container Trucks (3) & Aviation Fuel Tankers (2)
  const airportCargoTrucks = [0, 1, 2].map((idx) => {
    const truck = buildAirportGroundVehicle('container_truck');
    airportRoot.add(truck);
    return { mesh: truck, phase: idx * 0.33 };
  });
  const airportFuelTankers = [0, 1].map((idx) => {
    const tanker = buildAirportGroundVehicle('fuel_tanker');
    airportRoot.add(tanker);
    return { mesh: tanker, phase: idx * 0.5 };
  });

  // ---- DIGNIFIED DIPLOMATIC AIRPORT SECURITY CHECKPOINT (SEPARATE IN / OUT BOOTHS + LIFTING BARRIERS + CCTV) ----
  const gateGroup = new THREE.Group();
  gateGroup.position.set(A.securityGateX, 0, A.securityGateZ);
  const diplomaticStoneMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.58 });
  const diplomaticGoldMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.3, metalness: 0.65 });

  // Architectural canopy roof with emerald crown & gold cornice trim
  const gantryRoof = new THREE.Mesh(new THREE.BoxGeometry(22.6, 1.35, 7.2), emeraldMat);
  gantryRoof.position.set(0, 5.45, 0);
  gantryRoof.castShadow = true;
  gateGroup.add(gantryRoof);
  const gantryGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(23.0, 0.22, 7.5), diplomaticGoldMat);
  gantryGoldTrim.position.set(0, 4.72, 0);
  gateGroup.add(gantryGoldTrim);

  // Main overhead Diplomatic Airport Security Gate title + AAI Diplomatic Access + dedicated IN/OUT lane boards
  const secSignTex = makeSignTexture('മലബാർ അന്താരാഷ്ട്ര വിമാനത്താവളം · AAI', 'AIRPORT AUTHORITY · DIPLOMATIC ACCESS', '#064e3b', '#fde68a');
  const inLaneTex = makeSignTexture('പ്രവേശനം · IN', 'SECURITY CHECK', '#047857', '#fef08a');
  const outLaneTex = makeSignTexture('പുറത്തേക്ക് · OUT', 'EXIT CLEARANCE', '#1e3a8a', '#bae6fd');
  const dipLaneTex = makeSignTexture('DIPLOMATIC ACCESS', 'AAI · മുൻഗണനാ പാത', '#78350f', '#fde047');
  texturesToDispose.push(secSignTex, inLaneTex, outLaneTex, dipLaneTex);
  const dipLaneStrip = new THREE.Mesh(
    new THREE.BoxGeometry(2.8, 0.04, 18.0),
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65 })
  );
  dipLaneStrip.position.set(-1.95, 0.06, 0);
  gateGroup.add(dipLaneStrip);
  const dipSign = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.72, 0.16),
    new THREE.MeshStandardMaterial({ map: dipLaneTex, emissiveMap: dipLaneTex, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.35 })
  );
  dipSign.position.set(0, 6.72, 3.66);
  gateGroup.add(dipSign);

  const secSign = new THREE.Mesh(
    new THREE.BoxGeometry(16.6, 1.55, 0.22),
    new THREE.MeshStandardMaterial({ map: secSignTex, emissiveMap: secSignTex, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.3 })
  );
  secSign.position.set(0, 5.55, 3.66);
  gateGroup.add(secSign);
  const secSignBack = secSign.clone();
  secSignBack.position.z = -3.66;
  secSignBack.rotation.y = Math.PI;
  gateGroup.add(secSignBack);

  const inBadge = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.96, 0.18),
    new THREE.MeshStandardMaterial({ map: inLaneTex, emissiveMap: inLaneTex, emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.3 })
  );
  inBadge.position.set(-4.4, 4.18, 3.62);
  gateGroup.add(inBadge);
  const outBadge = new THREE.Mesh(
    new THREE.BoxGeometry(5.6, 0.96, 0.18),
    new THREE.MeshStandardMaterial({ map: outLaneTex, emissiveMap: outLaneTex, emissive: 0xffffff, emissiveIntensity: 0.4, roughness: 0.3 })
  );
  outBadge.position.set(4.4, 4.18, 3.62);
  gateGroup.add(outBadge);
  const outBadgeBack = outBadge.clone();
  outBadgeBack.position.z = -3.62;
  outBadgeBack.rotation.y = Math.PI;
  gateGroup.add(outBadgeBack);

  // Three dignified stone-clad Security Inspection Booths (West IN booth, Center Divider booth, East OUT booth)
  for (const bx of [-9.2, 0, 9.2]) {
    const boothPlinth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.3, 4.6), darkMetalMat);
    boothPlinth.position.set(bx, 0.15, 0);
    gateGroup.add(boothPlinth);
    const booth = new THREE.Mesh(new THREE.BoxGeometry(2.45, 3.2, 4.1), diplomaticStoneMat);
    booth.position.set(bx, 1.72, 0);
    booth.castShadow = true;
    gateGroup.add(booth);
    const boothWin = new THREE.Mesh(new THREE.BoxGeometry(2.52, 1.25, 3.0), terminalGlassMat);
    boothWin.position.set(bx, 2.25, 0);
    gateGroup.add(boothWin);
    const boothCollar = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 4.25), emeraldMat);
    boothCollar.position.set(bx, 3.36, 0);
    gateGroup.add(boothCollar);
    for (const pz of [-2.4, 2.4]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 5.2, 0.64), diplomaticStoneMat);
      pillar.position.set(bx, 2.6, pz);
      gateGroup.add(pillar);
    }
  }

  const makeBoomBarrier = (pivotX: number, dirSign: 1 | -1) => {
    const pivot = new THREE.Group();
    pivot.position.set(pivotX, 1.22, 2.05);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.28, 0.68), yellowMat);
    housing.position.set(0, -0.55, 0);
    pivot.add(housing);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.16, 0.14), redMat);
    arm.position.set(dirSign * 3.2, 0, 0);
    pivot.add(arm);
    for (let s = 0.8; s <= 5.6; s += 1.4) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.16), whiteMat);
      stripe.position.set(dirSign * s, 0, 0);
      pivot.add(stripe);
    }
    return pivot;
  };
  const securityBoomLeft = makeBoomBarrier(-7.6, 1);
  const securityBoomRight = makeBoomBarrier(7.6, -1);
  gateGroup.add(securityBoomLeft);
  gateGroup.add(securityBoomRight);

  for (const cx of [-10.2, 10.2]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 6.6, 8), darkMetalMat);
    pole.position.set(cx, 3.3, 3.6);
    gateGroup.add(pole);
    const camHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.62), whiteMat);
    camHead.position.set(cx, 6.4, 3.85);
    camHead.rotation.x = 0.35;
    camHead.rotation.y = cx > 0 ? -0.35 : 0.35;
    gateGroup.add(camHead);
    const camLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    camLed.position.set(cx, 6.42, 4.18);
    gateGroup.add(camLed);
  }
  airportRoot.add(gateGroup);

  // ---- DIPLOMATIC LANDSCAPED BOULEVARD MEDIAN + COLONNADE + SEPARATED IN/OUT APPROACH GANTRY ----
  const medianDivider = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.44, 136),
    new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.72 })
  );
  medianDivider.position.set(A.securityGateX, 0.24, A.securityGateZ + 74);
  airportRoot.add(medianDivider);
  // Diplomatic boulevard twin stone lamp piers along both outer edges of the airport approach
  for (let lz = A.securityGateZ + 18; lz <= A.securityGateZ + 126; lz += 22) {
    for (const sx of [-9.4, 9.4]) {
      const bPier = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.65), diplomaticStoneMat);
      bPier.position.set(A.securityGateX + sx, 1.1, lz);
      airportRoot.add(bPier);
      const bLampPole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 3.2, 8), darkMetalMat);
      bLampPole.position.set(A.securityGateX + sx, 3.7, lz);
      airportRoot.add(bLampPole);
      const bLampGlobe = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 10, 8),
        new THREE.MeshBasicMaterial({ color: 0xfef08a })
      );
      bLampGlobe.position.set(A.securityGateX + sx, 5.35, lz);
      airportRoot.add(bLampGlobe);
    }
  }

  const laneSignTex = makeSignTexture(
    '← പ്രവേശനം (INCOMING)  |  പുറത്തേക്ക് (OUTGOING) →',
    'DIPLOMATIC AIRPORT AVENUE · SECURITY CHECKPOINT AHEAD',
    '#064e3b',
    '#fde68a'
  );
  texturesToDispose.push(laneSignTex);
  const approachGantry = new THREE.Group();
  approachGantry.position.set(A.securityGateX, 0, A.securityGateZ + 38);
  for (const px of [-8.2, 8.2]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.55, 6.0, 0.55), diplomaticStoneMat);
    post.position.set(px, 3.0, 0);
    approachGantry.add(post);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.25, 0.72), diplomaticGoldMat);
    cap.position.set(px, 6.08, 0);
    approachGantry.add(cap);
  }
  const laneSignMesh = new THREE.Mesh(
    new THREE.BoxGeometry(16.6, 1.55, 0.24),
    new THREE.MeshStandardMaterial({ map: laneSignTex, emissiveMap: laneSignTex, emissive: 0xffffff, emissiveIntensity: 0.35, roughness: 0.3 })
  );
  laneSignMesh.position.set(0, 5.45, 0);
  approachGantry.add(laneSignMesh);
  airportRoot.add(approachGantry);

  // ---- DOMESTIC & INTERNATIONAL TERMINAL DOORWAY DROP-OFF SIGNS ----
  const domDoorTex = makeSignTexture(
    'ആഭ്യന്തര കവാടം · DOMESTIC',
    '3 SEC DROP-OFF / PICK-UP ZONE',
    '#1e3a8a',
    '#93c5fd'
  );
  const intlDoorTex = makeSignTexture(
    'അന്താരാഷ്ട്ര കവാടം · INTERNATIONAL',
    '3 SEC DROP-OFF / PICK-UP ZONE',
    '#065f46',
    '#fde68a'
  );
  texturesToDispose.push(domDoorTex, intlDoorTex);
  const domSign = new THREE.Mesh(
    new THREE.BoxGeometry(8.4, 1.3, 0.2),
    new THREE.MeshStandardMaterial({ map: domDoorTex, roughness: 0.3 })
  );
  domSign.position.set(A.terminalX - 18, 4.4, A.terminalZ + A.terminalDepth * 0.5 + 1.4);
  airportRoot.add(domSign);
  const intlSign = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 1.3, 0.2),
    new THREE.MeshStandardMaterial({ map: intlDoorTex, roughness: 0.3 })
  );
  intlSign.position.set(A.terminalX + 18, 4.4, A.terminalZ + A.terminalDepth * 0.5 + 1.4);
  airportRoot.add(intlSign);

  // ---- 3 ANIMATED AIRPORT PASSENGER CARS (INCOMING -> CCTV -> 3s DOORWAY PAUSE -> PARKING -> 3s DOORWAY PAUSE -> OUTGOING) ----
  const sharedCarWheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 10);
  sharedCarWheelGeo.rotateZ(Math.PI / 2);
  const sharedCarChassisGeo = new THREE.BoxGeometry(1.85, 0.68, 4.15);
  const sharedCarCabinGeo = new THREE.BoxGeometry(1.62, 0.58, 2.1);
  const sharedCarRoofGeo = new THREE.BoxGeometry(1.56, 0.1, 1.75);
  const makeAirportPassengerCar = (bodyHex: number) => {
    const cg = new THREE.Group();
    const bMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.28, metalness: 0.42 });
    const chassis = new THREE.Mesh(sharedCarChassisGeo, bMat);
    chassis.position.set(0, 0.56, 0);
    cg.add(chassis);
    const cabin = new THREE.Mesh(sharedCarCabinGeo, terminalGlassMat);
    cabin.position.set(0, 1.12, -0.1);
    cg.add(cabin);
    const roof = new THREE.Mesh(sharedCarRoofGeo, bMat);
    roof.position.set(0, 1.42, -0.1);
    cg.add(roof);
    for (const wx of [-0.92, 0.92]) {
      for (const wz of [-1.25, 1.25]) {
        const wh = new THREE.Mesh(sharedCarWheelGeo, darkMetalMat);
        wh.position.set(wx, 0.32, wz);
        cg.add(wh);
      }
    }
    return cg;
  };

  interface AirportCarSegment {
    x0: number;
    z0: number;
    x1: number;
    z1: number;
    dur: number;
    pauseAtEndSec: number;
  }
  const doorwayZ = A.terminalZ + A.terminalDepth * 0.5 + 7.2;
  const parkingX = A.terminalX + 46;
  const parkingZ = A.terminalZ + A.terminalDepth * 0.5 + 28;
  const incomingX = A.securityGateX - 3.6;
  const outgoingX = A.securityGateX + 3.6;

  const airportPassengerCars = [
    { color: 0xf8fafc, doorX: A.terminalX - 18, phaseOffsetSec: 0 },
    { color: 0x0284c7, doorX: A.terminalX + 18, phaseOffsetSec: 12 },
    { color: 0x059669, doorX: A.terminalX - 18, phaseOffsetSec: 24 },
  ].map((cfg, idx) => {
    const mesh = makeAirportPassengerCar(cfg.color);
    airportRoot.add(mesh);
    const pSlotX = parkingX + (idx - 1) * 5.2;
    const segments: AirportCarSegment[] = [
      // 1. Enter on Incoming lane -> CCTV Security Checkpoint (1.2s quick scan)
      { x0: incomingX, z0: A.securityGateZ + 96, x1: incomingX, z1: A.securityGateZ + 4, dur: 6.5, pauseAtEndSec: 1.2 },
      // 2. Drive through CCTV Gate -> approach Domestic/International Doorway Sign
      { x0: incomingX, z0: A.securityGateZ + 4, x1: incomingX, z1: doorwayZ, dur: 3.5, pauseAtEndSec: 0 },
      { x0: incomingX, z0: doorwayZ, x1: cfg.doorX, z1: doorwayZ, dur: 4.0, pauseAtEndSec: 3.0 }, // EXACT 3.0s PAUSE AT DOORWAY!
      // 3. Drive from Doorway into Airport Car Parking Bay
      { x0: cfg.doorX, z0: doorwayZ, x1: pSlotX, z1: doorwayZ, dur: 3.5, pauseAtEndSec: 0 },
      { x0: pSlotX, z0: doorwayZ, x1: pSlotX, z1: parkingZ, dur: 2.8, pauseAtEndSec: 2.5 }, // Park briefly in Airport Parking!
      // 4. Return from Parking -> stop at Domestic/International Doorway Sign for 3.0s pick-up!
      { x0: pSlotX, z0: parkingZ, x1: pSlotX, z1: doorwayZ + 3.2, dur: 2.5, pauseAtEndSec: 0 },
      { x0: pSlotX, z0: doorwayZ + 3.2, x1: cfg.doorX, z1: doorwayZ + 3.2, dur: 3.6, pauseAtEndSec: 3.0 }, // EXACT 3.0s PAUSE ON RETURN!
      // 5. Exit cleanly via Outgoing lane back to city
      { x0: cfg.doorX, z0: doorwayZ + 3.2, x1: outgoingX, z1: doorwayZ + 3.2, dur: 3.5, pauseAtEndSec: 0 },
      { x0: outgoingX, z0: doorwayZ + 3.2, x1: outgoingX, z1: A.securityGateZ + 96, dur: 7.5, pauseAtEndSec: 0.4 },
    ];
    const totalCycleSec = segments.reduce((acc, s) => acc + s.dur + s.pauseAtEndSec, 0);
    return { mesh, segments, totalCycleSec, phaseOffsetSec: cfg.phaseOffsetSec };
  });

  // ---- MAIN AIRPORT TERMINAL BUILDING (ARRIVALS · DEPARTURES · DOMESTIC + WALK-THROUGH AIRSIDE EXIT!) ----
  const termGroup = new THREE.Group();
  termGroup.position.set(A.terminalX, 0, A.terminalZ);

  const termRoof = new THREE.Mesh(new THREE.BoxGeometry(A.terminalWidth + 6, 1.35, A.terminalDepth + 6), steelMat);
  termRoof.position.set(0, 10.2, 0);
  termRoof.castShadow = true;
  termGroup.add(termRoof);
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(A.terminalWidth + 6.4, 0.45, A.terminalDepth + 6.4), emeraldMat);
  roofTrim.position.set(0, 9.45, 0);
  termGroup.add(roofTrim);

  const termFloor = new THREE.Mesh(
    new THREE.BoxGeometry(A.terminalWidth, 0.2, A.terminalDepth),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25 })
  );
  termFloor.position.set(0, 0.12, 0);
  termGroup.add(termFloor);

  for (const sx of [-A.terminalWidth * 0.5, A.terminalWidth * 0.5]) {
    const endWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 9.4, A.terminalDepth), whiteMat);
    endWall.position.set(sx, 4.8, 0);
    termGroup.add(endWall);
  }

  // Rear North Concourse Wall with OPEN Central Airside Exit Portal so player can walk straight through to Apron & Helipad!
  for (const nx of [-27, 27]) {
    const rearWallSeg = new THREE.Mesh(new THREE.BoxGeometry(34, 9.4, 0.7), whiteMat);
    rearWallSeg.position.set(nx, 4.8, -A.terminalDepth * 0.5);
    termGroup.add(rearWallSeg);
  }
  const rearTopHeader = new THREE.Mesh(new THREE.BoxGeometry(20, 4.8, 0.7), whiteMat);
  rearTopHeader.position.set(0, 7.1, -A.terminalDepth * 0.5);
  termGroup.add(rearTopHeader);

  // Front glass curtain wall sections flanking wide central automatic entrance
  for (const fx of [-27, 27]) {
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(34, 8.8, 0.35), terminalGlassMat);
    frontGlass.position.set(fx, 4.6, A.terminalDepth * 0.5);
    termGroup.add(frontGlass);
  }
  const frontTopGlass = new THREE.Mesh(new THREE.BoxGeometry(20, 4.4, 0.35), terminalGlassMat);
  frontTopGlass.position.set(0, 7.0, A.terminalDepth * 0.5);
  termGroup.add(frontTopGlass);

  const doorGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.12,
    metalness: 0.35,
    transparent: true,
    opacity: 0.62,
  });
  const terminalDoorLeft = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.5, 0.22), doorGlassMat);
  terminalDoorLeft.position.set(-2.2, 2.4, A.terminalDepth * 0.5);
  termGroup.add(terminalDoorLeft);
  const terminalDoorRight = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.5, 0.22), doorGlassMat);
  terminalDoorRight.position.set(2.2, 2.4, A.terminalDepth * 0.5);
  termGroup.add(terminalDoorRight);

  // Rear airside sliding doors (open smoothly when player walks through Terminal in Free Roam or unlocked mission!)
  const rearDoorLeft = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.5, 0.22), doorGlassMat);
  rearDoorLeft.position.set(-2.2, 2.4, -A.terminalDepth * 0.5);
  termGroup.add(rearDoorLeft);
  const rearDoorRight = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.5, 0.22), doorGlassMat);
  rearDoorRight.position.set(2.2, 2.4, -A.terminalDepth * 0.5);
  termGroup.add(rearDoorRight);

  const terminalExteriorVeil = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 4.6),
    new THREE.MeshBasicMaterial({ color: 0x0b1220, side: THREE.FrontSide })
  );
  terminalExteriorVeil.position.set(0, 2.4, A.terminalDepth * 0.5 - 0.35);
  termGroup.add(terminalExteriorVeil);

  const sectionSpecs: Array<{ x: number; title: string; sub: string; bg: string; accent: string }> = [
    { x: -28, title: 'ARRIVALS', sub: 'അറൈവൽസ് · GATE A', bg: '#064e3b', accent: '#34d399' },
    { x: 0, title: 'DEPARTURES', sub: 'ഡിപ്പാർച്ചേഴ്സ് · CHECK-IN', bg: '#0f172a', accent: '#fbbf24' },
    { x: 28, title: 'DOMESTIC', sub: 'ഡൊമസ്റ്റിക് · GATE C', bg: '#1e3a8a', accent: '#38bdf8' },
  ];
  for (const sec of sectionSpecs) {
    const tex = makeSignTexture(sec.title, sec.sub, sec.bg, sec.accent);
    texturesToDispose.push(tex);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(20, 2.4, 0.32),
      new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.4 })
    );
    board.position.set(sec.x, 9.9, A.terminalDepth * 0.5 + 3.2);
    termGroup.add(board);
  }

  // ---- TERMINAL INTERIOR ONLY: SECURITY CHECK-IN COUNTERS (ZERO HUMAN NPCs!) ----
  const terminalInteriorGroup = new THREE.Group();
  terminalInteriorGroup.visible = false;

  const counterBodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
  const counterTopMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.25 });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.85,
  });

  // 4 Check-in counters leaving wide central walk-through corridor open straight to rear airside doors!
  for (const [ci, cx] of [
    [1, -32],
    [2, -18],
    [3, 18],
    [4, 32],
  ] as const) {
    const desk = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.15, 1.9), counterBodyMat);
    desk.position.set(cx, 0.72, -3.5);
    terminalInteriorGroup.add(desk);
    const top = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.14, 2.05), counterTopMat);
    top.position.set(cx, 1.34, -3.5);
    terminalInteriorGroup.add(top);
    for (const mx of [-1.4, 1.4]) {
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.5, 0.08), screenMat);
      mon.position.set(cx + mx, 1.72, -3.6);
      terminalInteriorGroup.add(mon);
    }
    const belt = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.38, 1.65), darkMetalMat);
    belt.position.set(cx + 4.4, 0.35, -3.5);
    terminalInteriorGroup.add(belt);
    const numTex = makeSignTexture(`CHECK-IN 0${ci}`, 'SECURITY & BAGGAGE', '#0f172a', '#38bdf8');
    texturesToDispose.push(numTex);
    const numBoard = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.95, 0.14),
      new THREE.MeshStandardMaterial({ map: numTex, emissiveMap: numTex, emissive: 0xffffff, emissiveIntensity: 0.5 })
    );
    numBoard.position.set(cx, 3.85, -3.5);
    terminalInteriorGroup.add(numBoard);
  }

  for (const sx of [-10, 0, 10]) {
    for (const px of [-0.95, 0.95]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 2.6, 0.65), steelMat);
      post.position.set(sx + px, 1.45, 3.2);
      terminalInteriorGroup.add(post);
    }
    const archTop = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.32, 0.68), darkMetalMat);
    archTop.position.set(sx, 2.8, 3.2);
    terminalInteriorGroup.add(archTop);
    const archLed = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 0.1, 0.72),
      new THREE.MeshBasicMaterial({ color: 0x22c55e })
    );
    archLed.position.set(sx, 2.8, 3.2);
    terminalInteriorGroup.add(archLed);
    const xrayBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.35, 2.2), darkMetalMat);
    xrayBox.position.set(sx + 2.4, 0.85, 3.2);
    terminalInteriorGroup.add(xrayBox);
    const conveyor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 4.4), steelMat);
    conveyor.position.set(sx + 2.4, 0.72, 3.2);
    terminalInteriorGroup.add(conveyor);
  }
  for (const lx of [-24, 0, 24]) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.18, 0.9),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    strip.position.set(lx, 9.1, 0);
    terminalInteriorGroup.add(strip);
  }
  terminalInteriorGroup.add(buildAirportCheckInInterior3D(texturesToDispose));
  termGroup.add(terminalInteriorGroup);

  // ---- 4 ELEVATED JET BRIDGES (1 per Airliner — ZERO Gate Sharing!) ----
  const gateLocalXs = [-34, -12, 12, 34];
  for (const gx of gateLocalXs) {
    const tunnel = new THREE.Mesh(new THREE.BoxGeometry(3.2, 3.1, 17.5), steelMat);
    tunnel.position.set(gx, 4.2, -A.terminalDepth * 0.5 - 8.8);
    tunnel.castShadow = true;
    termGroup.add(tunnel);
    const tunnelWin = new THREE.Mesh(new THREE.BoxGeometry(3.26, 1.1, 14.5), terminalGlassMat);
    tunnelWin.position.set(gx, 4.4, -A.terminalDepth * 0.5 - 8.8);
    termGroup.add(tunnelWin);
    const supportLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 4.0, 10), darkMetalMat);
    supportLeg.position.set(gx, 2.0, -A.terminalDepth * 0.5 - 14.2);
    termGroup.add(supportLeg);
    const dockCollar = new THREE.Mesh(new THREE.BoxGeometry(3.6, 3.4, 1.4), darkMetalMat);
    dockCollar.position.set(gx, 4.2, -A.terminalDepth * 0.5 - 17.8);
    termGroup.add(dockCollar);
  }
  airportRoot.add(termGroup);

  // ---- LARGE OUTDOOR AIRPORT CAR PARKING LOT ----
  const parkLot = new THREE.Mesh(new THREE.BoxGeometry(62, 0.12, 34), asphaltMat);
  parkLot.position.set(A.parkingX, 0.06, A.parkingZ);
  airportRoot.add(parkLot);
  const parkedColors = [0x0f766e, 0x1d4ed8, 0xd97706, 0x334155, 0xbe123c, 0x059669];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 6; col++) {
      const sx = A.parkingX - 24 + col * 9.2;
      const sz = A.parkingZ - 9 + row * 17.5;
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 5.2), whiteMat);
      line.position.set(sx - 4.4, 0.14, sz);
      airportRoot.add(line);
      if ((row + col) % 2 === 0 && !(row === 1 && col === 3)) {
        const parkedCar = buildLightweightParkedCarMesh(
          parkedColors[(row * 6 + col) % parkedColors.length]
        );
        parkedCar.position.set(sx, 0.13, sz);
        parkedCar.rotation.y = row === 0 ? 0 : Math.PI;
        airportRoot.add(parkedCar);
      }
    }
  }

  // ---- WIDE UNOBSTRUCTED RUNWAY, TAXIWAY, ATC TOWER, AIRSIDE HELIPAD & AVIATION FUEL DEPOT ----
  const runwayMesh = new THREE.Mesh(new THREE.BoxGeometry(A.runwayLength, 0.16, A.runwayWidth), asphaltMat);
  runwayMesh.position.set(A.centerX, 0.08, A.runwayZ);
  runwayMesh.receiveShadow = true;
  airportRoot.add(runwayMesh);
  for (let rx = -144; rx <= 144; rx += 14) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.04, 0.9), whiteMat);
    dash.position.set(A.centerX + rx, 0.18, A.runwayZ);
    airportRoot.add(dash);
  }
  const taxiwayMesh = new THREE.Mesh(new THREE.BoxGeometry(A.runwayLength - 28, 0.14, 12), asphaltMat);
  taxiwayMesh.position.set(A.centerX, 0.07, A.taxiwayZ);
  airportRoot.add(taxiwayMesh);
  for (const cx of [-126, 0, 126]) {
    const conn = new THREE.Mesh(new THREE.BoxGeometry(12, 0.14, Math.abs(A.runwayZ - A.taxiwayZ)), asphaltMat);
    conn.position.set(A.centerX + cx, 0.07, (A.runwayZ + A.taxiwayZ) * 0.5);
    airportRoot.add(conn);
  }

  // Modern ATC Control Tower (East side of Terminal, well clear of Helipad!)
  const atcBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.6, 22, 12), whiteMat);
  atcBase.position.set(A.centerX + 76, 11, A.terminalZ - 14);
  airportRoot.add(atcBase);
  const atcCab = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 4.2, 4.8, 12), terminalGlassMat);
  atcCab.position.set(A.centerX + 76, 24, A.terminalZ - 14);
  airportRoot.add(atcCab);
  const atcRoof = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 6.9, 0.9, 12), emeraldMat);
  atcRoof.position.set(A.centerX + 76, 26.8, A.terminalZ - 14);
  airportRoot.add(atcRoof);

  // Airside Rescue Helipad ("H") — 36m NORTH of south security wall (ZERO wall collision!)
  const heliPad = new THREE.Mesh(new THREE.CylinderGeometry(10.2, 10.6, 0.16, 28), darkMetalMat);
  heliPad.position.set(A.helipadX, 0.1, A.helipadZ);
  airportRoot.add(heliPad);
  const heliRing = new THREE.Mesh(
    new THREE.RingGeometry(7.8, 8.9, 32),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
  );
  heliRing.rotation.x = -Math.PI / 2;
  heliRing.position.set(A.helipadX, 0.2, A.helipadZ);
  airportRoot.add(heliRing);
  // Crisp white "H" bars on Helipad
  for (const hx of [-2.4, 2.4]) {
    const hBar = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 6.4), whiteMat);
    hBar.position.set(A.helipadX + hx, 0.2, A.helipadZ);
    airportRoot.add(hBar);
  }
  const hCross = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.04, 1.1), whiteMat);
  hCross.position.set(A.helipadX, 0.2, A.helipadZ);
  airportRoot.add(hCross);

  // ---- DEDICATED AVIATION FUEL DEPOT (AVGAS / JET-A1 FOR HELICOPTER & AIRPLANES!) ----
  const avFuelGroup = new THREE.Group();
  avFuelGroup.position.set(A.aviationFuelX, 0, A.aviationFuelZ);
  const avPad = new THREE.Mesh(new THREE.CylinderGeometry(13.5, 13.8, 0.12, 28), darkMetalMat);
  avPad.position.y = 0.08;
  avFuelGroup.add(avPad);
  const avRing = new THREE.Mesh(
    new THREE.RingGeometry(10.8, 12.0, 32),
    new THREE.MeshBasicMaterial({ color: 0xf97316, side: THREE.DoubleSide })
  );
  avRing.rotation.x = -Math.PI / 2;
  avRing.position.y = 0.17;
  avFuelGroup.add(avRing);
  // Twin Horizontal Aviation Jet-A1 / AvGas Storage Tanks on the east side of the pad
  for (const tz of [-5.2, 5.2]) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 8.8, 18), whiteMat);
    tank.rotation.z = Math.PI / 2;
    tank.position.set(14.5, 2.4, tz);
    tank.castShadow = true;
    avFuelGroup.add(tank);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(2.16, 2.16, 1.6, 18), yellowMat);
    band.rotation.z = Math.PI / 2;
    band.position.set(14.5, 2.4, tz);
    avFuelGroup.add(band);
  }
  // Fuel Dispenser Pillar + Hose + Canopy
  const avDisp = new THREE.Mesh(new THREE.BoxGeometry(1.5, 2.3, 1.2), redMat);
  avDisp.position.set(8.8, 1.25, 0);
  avFuelGroup.add(avDisp);
  const avSignTex = makeSignTexture('⛽ AVIATION FUEL', 'JET-A1 · HELICOPTER & AIRCRAFT REFUEL', '#7c2d12', '#facc15');
  texturesToDispose.push(avSignTex);
  const avSign = new THREE.Mesh(
    new THREE.BoxGeometry(12.2, 2.2, 0.28),
    new THREE.MeshStandardMaterial({ map: avSignTex, emissiveMap: avSignTex, emissive: 0xffffff, emissiveIntensity: 0.4 })
  );
  avSign.position.set(13.5, 6.4, 0);
  avSign.rotation.y = -Math.PI / 2;
  avFuelGroup.add(avSign);
  // Parked Aviation Refuel Bowser Truck beside the tanks
  const avBowser = new THREE.Group();
  avBowser.position.set(8.2, 0.14, -9.2);
  avBowser.rotation.y = Math.PI * 0.5;
  const bCab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.0, 2.4), yellowMat);
  bCab.position.set(0, 1.4, 3.2);
  avBowser.add(bCab);
  const bTank = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 5.6, 14), whiteMat);
  bTank.rotation.x = Math.PI / 2;
  bTank.position.set(0, 1.75, -1.0);
  avBowser.add(bTank);
  avFuelGroup.add(avBowser);
  airportRoot.add(avFuelGroup);

  // ---- AIRPORT GROUND SUPPORT VEHICLES ----
  const baggageCart = buildAirportGroundVehicle('baggage_cart');
  airportRoot.add(baggageCart);

  const shuttleBus = buildAirportGroundVehicle('shuttle_bus');
  airportRoot.add(shuttleBus);

  const airportFireTruck = buildAirportGroundVehicle('airport_fire');
  airportFireTruck.position.set(A.centerX + 86, 0.14, A.taxiwayZ + 12);
  airportFireTruck.rotation.y = Math.PI * 0.5;
  airportRoot.add(airportFireTruck);

  const pushbackTug = buildAirportGroundVehicle('tow_tug');
  airportRoot.add(pushbackTug);

  // ---- 4 SIMULTANEOUS DYNAMIC AI AIRPLANES (4 DISTINCT GATES + SMOOTH ANALYTICAL-TANGENT SPLINES!) ----
  const airlinerDefs = [
    { livery: 0x0284c7, tail: 0x047857, gateX: A.terminalX - 34, phaseOffset: 0.0 },
    { livery: 0x059669, tail: 0xf59e0b, gateX: A.terminalX - 12, phaseOffset: 0.25 },
    { livery: 0x1d4ed8, tail: 0xef4444, gateX: A.terminalX + 12, phaseOffset: 0.50 },
    { livery: 0x0f766e, tail: 0x38bdf8, gateX: A.terminalX + 34, phaseOffset: 0.75 },
  ];
  const dynamicPlanes = airlinerDefs.map((def) => {
    const mesh = buildCommercialAirliner(def.livery, def.tail);
    mesh.scale.setScalar(0.84);
    mesh.traverse((o) => {
      o.frustumCulled = false;
    });
    airportRoot.add(mesh);

    const gx = def.gateX;
    const gateZ = A.terminalZ - A.terminalDepth * 0.5 - 22;
    const taxiZ = A.taxiwayZ;
    const rwZ = A.runwayZ;
    // Continuous, smooth curved taxiway/apron/flight keyframes (ZERO instantaneous 90°/180° turns!)
    const routeKeys: PlaneKeyframe[] = [
      // Final Approach (West -> East)
      { u: 0.0, x: A.centerX - 340, y: 52, z: rwZ, pitch: 0.07, roll: 0 },
      { u: 0.16, x: A.centerX - 140, y: 8.5, z: rwZ, pitch: 0.06, roll: 0 },
      { u: 0.21, x: A.centerX - 85, y: 0.2, z: rwZ, pitch: 0.01, roll: 0 },
      // Smooth Runway Deceleration + Curved High-Speed Exit East onto Parallel Taxiway
      { u: 0.28, x: A.centerX + 108, y: 0.2, z: rwZ, pitch: 0, roll: 0 },
      { u: 0.31, x: A.centerX + 126, y: 0.2, z: (rwZ + taxiZ) * 0.5, pitch: 0, roll: 0 },
      { u: 0.34, x: A.centerX + 102, y: 0.2, z: taxiZ, pitch: 0, roll: 0 },
      // Smooth Taxi West to Gate Turn-In Arc
      { u: 0.40, x: gx + 14, y: 0.2, z: taxiZ, pitch: 0, roll: 0 },
      { u: 0.43, x: gx, y: 0.2, z: (taxiZ + gateZ) * 0.5, pitch: 0, roll: 0 },
      { u: 0.46, x: gx, y: 0.2, z: gateZ, pitch: 0, roll: 0, parkedYaw: 0 },
      // Parked at Jet Bridge Boarding Gate (nose facing +Z toward terminal!)
      { u: 0.62, x: gx, y: 0.2, z: gateZ, pitch: 0, roll: 0, parkedYaw: 0, reverse: true },
      // Straight Coaxial Front-Nose Tow Pushback along -Z onto Taxiway (ZERO sideways sliding!)
      { u: 0.69, x: gx, y: 0.2, z: taxiZ, pitch: 0, roll: 0 },
      // Smooth Forward Taxi West along Taxiway & Sweeping Curve onto West Runway Threshold
      { u: 0.76, x: A.centerX - 102, y: 0.2, z: taxiZ, pitch: 0, roll: 0 },
      { u: 0.79, x: A.centerX - 126, y: 0.2, z: (taxiZ + rwZ) * 0.5, pitch: 0, roll: 0 },
      { u: 0.82, x: A.centerX - 110, y: 0.2, z: rwZ, pitch: 0, roll: 0 },
      // Full-Power Takeoff Roll, Smooth Rotation & Scenic Climbing Bank Out
      { u: 0.89, x: A.centerX + 45, y: 0.2, z: rwZ, pitch: -0.02, roll: 0 },
      { u: 0.94, x: A.centerX + 185, y: 22, z: rwZ - 14, pitch: -0.16, roll: 0.08 },
      { u: 1.0, x: A.centerX + 360, y: 68, z: rwZ - 76, pitch: -0.14, roll: 0.14 },
    ];
    return { ...def, mesh, routeKeys, smoothYaw: Math.PI * 0.5, smoothPitch: 0, smoothRoll: 0 };
  });

  // ---- CONTINUOUS AIRPORT PERIMETER SECURITY WALL (CONNECTS TO TERMINAL + OPEN SERVICE GATE IN FREE ROAM!) ----
  const secWallBaseMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  const secFenceMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.5,
    metalness: 0.65,
    transparent: true,
    opacity: 0.78,
  });
  const addAirportWallSpan = (x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz);
    if (len < 1.0) return;
    const midX = (x1 + x2) * 0.5;
    const midZ = (z1 + z2) * 0.5;
    const yaw = Math.atan2(dx, dz);
    const spanGroup = new THREE.Group();
    spanGroup.position.set(midX, 0, midZ);
    spanGroup.rotation.y = yaw;

    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.4, len), secWallBaseMat);
    lowerWall.position.set(0, 1.2, 0);
    lowerWall.castShadow = true;
    lowerWall.receiveShadow = true;
    spanGroup.add(lowerWall);

    const upperFence = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.75, len), secFenceMat);
    upperFence.position.set(0, 3.28, 0);
    spanGroup.add(upperFence);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, len), yellowMat);
    topRail.position.set(0, 4.22, 0);
    spanGroup.add(topRail);

    const pillarCount = Math.max(2, Math.floor(len / 18));
    for (let pi = 0; pi <= pillarCount; pi++) {
      const pz = -len * 0.5 + (pi / pillarCount) * len;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.45, 0.95), concreteMat);
      pil.position.set(0, 2.22, pz);
      spanGroup.add(pil);
    }
    airportRoot.add(spanGroup);
  };

  // South-West wall: West corner -> Left wall of Main Terminal
  addAirportWallSpan(SW.minX, SW.southWallZ, SW.terminalLeftX + 0.4, SW.southWallZ);
  // South-East wall split around Airside Service Gate [serviceGateMinX..serviceGateMaxX] so Free Roam opens cleanly!
  addAirportWallSpan(SW.terminalRightX - 0.4, SW.southWallZ, SW.serviceGateMinX, SW.southWallZ);
  addAirportWallSpan(SW.serviceGateMaxX, SW.southWallZ, SW.maxX, SW.southWallZ);
  // Sliding Airside Service Gate Leaf (automatically slides open in Free Roam!)
  const airsideGateLeaf = new THREE.Mesh(
    new THREE.BoxGeometry(SW.serviceGateMaxX - SW.serviceGateMinX, 3.6, 0.42),
    emeraldMat
  );
  airsideGateLeaf.position.set((SW.serviceGateMinX + SW.serviceGateMaxX) * 0.5, 1.85, SW.southWallZ);
  airportRoot.add(airsideGateLeaf);

  // West, North, and East perimeter walls (36m clear of Helipad & Aviation Fuel Depot!)
  addAirportWallSpan(SW.minX, SW.southWallZ, SW.minX, SW.minZ);
  addAirportWallSpan(SW.minX, SW.minZ, SW.maxX, SW.minZ);
  addAirportWallSpan(SW.maxX, SW.minZ, SW.maxX, SW.southWallZ);

  const airsideSignTex = makeSignTexture('AIRSIDE · HELIPAD & FUEL', 'FREE ROAM OPEN · TERMINAL & GATE', '#065f46', '#facc15');
  texturesToDispose.push(airsideSignTex);
  const wSign = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 1.5, 0.16),
    new THREE.MeshStandardMaterial({ map: airsideSignTex, roughness: 0.4 })
  );
  wSign.position.set(SW.serviceGateMinX - 6, 3.1, SW.southWallZ + 0.5);
  airportRoot.add(wSign);

  root.add(airportRoot);

  /* ==========================================================================
   * 2. MIXED STRAIGHT + CURVED TWIN-TRACK RAILWAY, WALK-THROUGH STATIONS & RIVER BRIDGES
   * ======================================================================== */
  const railRoot = new THREE.Group();
  // Procedural speckled crushed-stone railway ballast texture (മെറ്റൽ കല്ലുകൾ)
  const ballastCanvas = document.createElement('canvas');
  ballastCanvas.width = 256;
  ballastCanvas.height = 256;
  const bCtx = ballastCanvas.getContext('2d');
  if (bCtx) {
    bCtx.fillStyle = '#64748b';
    bCtx.fillRect(0, 0, 256, 256);
    const stonePalette = ['#475569', '#94a3b8', '#334155', '#cbd5e1', '#52525b', '#78716c'];
    let seed = 1337;
    const nextRand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let k = 0; k < 2200; k++) {
      bCtx.fillStyle = stonePalette[Math.floor(nextRand() * stonePalette.length)];
      const sx = nextRand() * 256;
      const sy = nextRand() * 256;
      const sw = 2 + nextRand() * 5.5;
      const sh = 2 + nextRand() * 4.5;
      bCtx.fillRect(sx, sy, sw, sh);
    }
  }
  const ballastStoneTex = new THREE.CanvasTexture(ballastCanvas);
  ballastStoneTex.wrapS = THREE.RepeatWrapping;
  ballastStoneTex.wrapT = THREE.RepeatWrapping;
  ballastStoneTex.colorSpace = THREE.SRGBColorSpace;
  texturesToDispose.push(ballastStoneTex);

  const ballastMat = new THREE.MeshStandardMaterial({
    map: ballastStoneTex,
    color: 0xd1d5db,
    roughness: 0.96,
  });
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x573b22, roughness: 0.9 });
  const railSteelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.88 });
  const oheMastMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.38, metalness: 0.72 });
  const oheWireMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.8 });
  const viaductParapetMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.82 });
  const tunnelStoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 });
  const tunnelDarkVaultMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.96,
    side: THREE.DoubleSide,
  });
  const mountainGreenMat = new THREE.MeshStandardMaterial({ color: 0x22543d, roughness: 0.94 });

  const trackSamples = RAILWAY_LOOP_SAMPLES.length;
  const halfTrack = RAILWAY_WORLD_SPEC.trackHalfSpacingM; // 2.25m
  const railCurvesPts: THREE.Vector3[][] = [[], [], [], []];
  const oheContactUpPts: THREE.Vector3[] = [];
  const oheCatenaryUpPts: THREE.Vector3[] = [];
  const oheContactDownPts: THREE.Vector3[] = [];
  const oheCatenaryDownPts: THREE.Vector3[] = [];
  const sleeperGeo = new THREE.BoxGeometry(3.2, 0.14, 0.34);
  const sleeperInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, trackSamples * 2);
  const dummy = new THREE.Object3D();

  // Build continuous full-width trapezoidal crushed-stone ballast embankment (9.6m top / 11.8m base)
  // PLUS continuous solid concrete viaduct deck + raised side parapets along elevated bridge ramps!
  const ballastPositions: number[] = [];
  const ballastUvs: number[] = [];
  const ballastIndices: number[] = [];
  const viaductPositions: number[] = [];
  const viaductIndices: number[] = [];
  const oheMastMatrices: THREE.Matrix4[] = [];
  const oheCrossMatrices: THREE.Matrix4[] = [];
  const oheDropperMatrices: THREE.Matrix4[] = [];
  const viaductPierMatrices: THREE.Matrix4[] = [];
  const viaductCapMatrices: THREE.Matrix4[] = [];
  const viaductFootingMatrices: THREE.Matrix4[] = [];
  const viaductAbutmentMatrices: THREE.Matrix4[] = [];
  let accumPierArc = 0;

  const tunnelRef = sampleRailwayLoop(RAILWAY_WORLD_SPEC.tunnels[0].trackU);
  let accumArc = 0;

  for (let i = 0; i <= trackSamples; i++) {
    const p = RAILWAY_LOOP_SAMPLES[i % trackSamples];
    if (i > 0) {
      const prev = RAILWAY_LOOP_SAMPLES[(i - 1) % trackSamples];
      accumArc += Math.hypot(p.x - prev.x, p.z - prev.z);
    }
    const vUv = accumArc * 0.14;
    const topHalfW = 4.75;
    const botHalfW = 5.95;
    const yTop = p.y + 0.14;
    const yBot = p.y > 0.35 ? p.y - 0.58 : -0.18;

    // 4 vertices per cross-section ring: bot-Left, top-Left, top-Right, bot-Right
    ballastPositions.push(
      p.x - p.nx * botHalfW, yBot, p.z - p.nz * botHalfW,
      p.x - p.nx * topHalfW, yTop, p.z - p.nz * topHalfW,
      p.x + p.nx * topHalfW, yTop, p.z + p.nz * topHalfW,
      p.x + p.nx * botHalfW, yBot, p.z + p.nz * botHalfW
    );
    ballastUvs.push(
      0, vUv,
      0.18, vUv,
      0.82, vUv,
      1, vUv
    );

    // Solid concrete viaduct deck with raised side parapet curbs on elevated spans (y > 0.25m)
    const deckY = p.y > 0.25 ? p.y - 0.56 : -0.85;
    const paraTopY = p.y > 0.25 ? p.y + 0.62 : -0.55;
    const vHalf = 5.35;
    viaductPositions.push(
      p.x - p.nx * vHalf, paraTopY, p.z - p.nz * vHalf,
      p.x - p.nx * vHalf, deckY, p.z - p.nz * vHalf,
      p.x + p.nx * vHalf, deckY, p.z + p.nz * vHalf,
      p.x + p.nx * vHalf, paraTopY, p.z + p.nz * vHalf
    );

    if (i < trackSamples) {
      const a = i * 4;
      const b = (i + 1) * 4;
      // Left gravel slope, flat top gravel bed, right gravel slope
      ballastIndices.push(
        a, b, a + 1, a + 1, b, b + 1,
        a + 1, b + 1, a + 2, a + 2, b + 1, b + 2,
        a + 2, b + 2, a + 3, a + 3, b + 2, b + 3
      );
      if (p.y > 0.25 || RAILWAY_LOOP_SAMPLES[(i + 1) % trackSamples].y > 0.25) {
        // Left parapet wall, solid soffit bottom slab, right parapet wall
        viaductIndices.push(
          a, b, a + 1, a + 1, b, b + 1,
          a + 1, b + 1, a + 2, a + 2, b + 1, b + 2,
          a + 2, b + 2, a + 3, a + 3, b + 2, b + 3,
          // Double-sided inward parapet faces so parapet looks solid from train & camera
          a + 1, a, b, a + 1, b, b + 1,
          a + 3, a + 2, b + 2, a + 3, b + 2, b + 3
        );
      }

      // Up-line (+halfTrack) & Down-line (-halfTrack) twin steel rails
      railCurvesPts[0].push(new THREE.Vector3(p.x + p.nx * (halfTrack - 0.82), p.y + 0.28, p.z + p.nz * (halfTrack - 0.82)));
      railCurvesPts[1].push(new THREE.Vector3(p.x + p.nx * (halfTrack + 0.82), p.y + 0.28, p.z + p.nz * (halfTrack + 0.82)));
      railCurvesPts[2].push(new THREE.Vector3(p.x + p.nx * (-halfTrack - 0.82), p.y + 0.28, p.z + p.nz * (-halfTrack - 0.82)));
      railCurvesPts[3].push(new THREE.Vector3(p.x + p.nx * (-halfTrack + 0.82), p.y + 0.28, p.z + p.nz * (-halfTrack + 0.82)));

      // Continuous Overhead Electric Catenary Contact Wire (y + 5.55m) & Messenger Wire (y + 6.12m) on BOTH tracks!
      oheContactUpPts.push(new THREE.Vector3(p.x + p.nx * halfTrack, p.y + 5.55, p.z + p.nz * halfTrack));
      oheCatenaryUpPts.push(new THREE.Vector3(p.x + p.nx * halfTrack, p.y + 6.12, p.z + p.nz * halfTrack));
      oheContactDownPts.push(new THREE.Vector3(p.x - p.nx * halfTrack, p.y + 5.55, p.z - p.nz * halfTrack));
      oheCatenaryDownPts.push(new THREE.Vector3(p.x - p.nx * halfTrack, p.y + 6.12, p.z - p.nz * halfTrack));

      dummy.rotation.order = 'YXZ';
      dummy.scale.set(1, 1, 1);
      dummy.position.set(p.x + p.nx * halfTrack, p.y + 0.19, p.z + p.nz * halfTrack);
      dummy.rotation.set(-p.pitchRad, p.heading, 0);
      dummy.updateMatrix();
      sleeperInst.setMatrixAt(i * 2, dummy.matrix);

      dummy.position.set(p.x - p.nx * halfTrack, p.y + 0.19, p.z - p.nz * halfTrack);
      dummy.rotation.set(-p.pitchRad, p.heading, 0);
      dummy.updateMatrix();
      sleeperInst.setMatrixAt(i * 2 + 1, dummy.matrix);

      // Standard flat concrete railway bridge piers (smooth continuous deck above — ZERO stepped staircase blocks!)
      const nextP = RAILWAY_LOOP_SAMPLES[(i + 1) % trackSamples];
      const segArc = Math.hypot(nextP.x - p.x, nextP.z - p.z);
      if (p.y > 0.35) {
        const overWater =
          isNavigableWaterAt(p.x, p.z, 0) ||
          Math.abs(p.x - -202) < 28 ||
          Math.abs(p.x - 76) < 26;
        const overRoad = minDistanceToAnyRoad(p.x, p.z) < 13.5;
        accumPierArc += segArc;
        const wasLow = RAILWAY_LOOP_SAMPLES[(i - 1 + trackSamples) % trackSamples].y <= 0.35;
        const willBeLow = nextP.y <= 0.35;
        if ((wasLow || willBeLow) && !overWater && !overRoad) {
          // Clean sloped concrete abutment transition where bridge ramp meets grade
          const abH = Math.max(0.8, p.y + 0.3);
          dummy.position.set(p.x, abH * 0.5 - 0.35, p.z);
          dummy.rotation.set(0, p.heading, 0);
          dummy.scale.set(1, abH, 1);
          dummy.updateMatrix();
          viaductAbutmentMatrices.push(dummy.matrix.clone());
          dummy.scale.set(1, 1, 1);
        } else if (p.y > 1.35 && accumPierArc >= 20 && !overWater && !overRoad) {
          accumPierArc = 0;
          const pierH = Math.max(1.0, p.y - 1.05);
          // Pier cap crossbeam directly beneath viaduct soffit
          dummy.position.set(p.x, p.y - 0.85, p.z);
          dummy.rotation.set(0, p.heading, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          viaductCapMatrices.push(dummy.matrix.clone());
          // Twin cylindrical concrete piers + base footing pad
          for (const side of [-1, 1] as const) {
            const px = p.x + p.nx * side * 3.15;
            const pz = p.z + p.nz * side * 3.15;
            dummy.position.set(px, pierH * 0.5 - 0.35, pz);
            dummy.rotation.set(0, p.heading, 0);
            dummy.scale.set(1, pierH, 1);
            dummy.updateMatrix();
            viaductPierMatrices.push(dummy.matrix.clone());
          }
          dummy.position.set(p.x, 0.08, p.z);
          dummy.rotation.set(0, p.heading, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          viaductFootingMatrices.push(dummy.matrix.clone());
          dummy.scale.set(1, 1, 1);
        }
      } else {
        accumPierArc = 0;
      }

      // Overhead Electric Catenary Masts + Portal Crossbeams EVERYWHERE (including bridges; skipping inside tunnel & on roads!)
      if (i % 4 === 0) {
        const insideTunnel = Math.hypot(p.x - tunnelRef.x, p.z - tunnelRef.z) < 54;
        const onRoad = minDistanceToAnyRoad(p.x, p.z) < 11.5;
        if (!insideTunnel && !onRoad) {
          for (const side of [-1, 1] as const) {
            dummy.position.set(p.x + p.nx * side * 5.05, p.y + 3.15, p.z + p.nz * side * 5.05);
            dummy.rotation.set(0, p.heading, 0);
            dummy.updateMatrix();
            oheMastMatrices.push(dummy.matrix.clone());

            // Vertical dropper hanger connecting messenger wire to contact wire
            dummy.position.set(p.x + p.nx * side * halfTrack, p.y + 5.84, p.z + p.nz * side * halfTrack);
            dummy.rotation.set(0, p.heading, 0);
            dummy.updateMatrix();
            oheDropperMatrices.push(dummy.matrix.clone());
          }
          dummy.position.set(p.x, p.y + 6.24, p.z);
          dummy.rotation.set(0, p.heading, 0);
          dummy.updateMatrix();
          oheCrossMatrices.push(dummy.matrix.clone());
        }
      }
    }
  }
  sleeperInst.instanceMatrix.needsUpdate = true;
  sleeperInst.computeBoundingSphere();
  railRoot.add(sleeperInst);

  // Add Continuous Full-Width Crushed-Stone Ballast Embankment Mesh (മെറ്റൽ കല്ലുകൾ)
  const ballastGeo = new THREE.BufferGeometry();
  ballastGeo.setAttribute('position', new THREE.Float32BufferAttribute(ballastPositions, 3));
  ballastGeo.setAttribute('uv', new THREE.Float32BufferAttribute(ballastUvs, 2));
  ballastGeo.setIndex(ballastIndices);
  ballastGeo.computeVertexNormals();
  const ballastMesh = new THREE.Mesh(ballastGeo, ballastMat);
  ballastMesh.receiveShadow = true;
  railRoot.add(ballastMesh);

  // Add Continuous Solid Elevated Concrete Viaduct Deck + Side Parapets
  if (viaductIndices.length > 0) {
    const viaductGeo = new THREE.BufferGeometry();
    viaductGeo.setAttribute('position', new THREE.Float32BufferAttribute(viaductPositions, 3));
    viaductGeo.setIndex(viaductIndices);
    viaductGeo.computeVertexNormals();
    const viaductMesh = new THREE.Mesh(viaductGeo, viaductParapetMat);
    viaductMesh.receiveShadow = true;
    railRoot.add(viaductMesh);
  }

  // Standard flat concrete railway bridge piers, cap beams, footings & abutments (ZERO staircase steps!)
  if (viaductPierMatrices.length > 0) {
    const pierInst = new THREE.InstancedMesh(
      new THREE.CylinderGeometry(0.72, 0.86, 1, 12),
      concreteMat,
      viaductPierMatrices.length
    );
    viaductPierMatrices.forEach((m, idx) => pierInst.setMatrixAt(idx, m));
    pierInst.instanceMatrix.needsUpdate = true;
    pierInst.computeBoundingSphere();
    pierInst.castShadow = true;
    pierInst.receiveShadow = true;
    railRoot.add(pierInst);
  }
  if (viaductCapMatrices.length > 0) {
    const capInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(10.6, 0.82, 2.2),
      concreteMat,
      viaductCapMatrices.length
    );
    viaductCapMatrices.forEach((m, idx) => capInst.setMatrixAt(idx, m));
    capInst.instanceMatrix.needsUpdate = true;
    capInst.computeBoundingSphere();
    capInst.receiveShadow = true;
    railRoot.add(capInst);
  }
  if (viaductFootingMatrices.length > 0) {
    const footInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(9.6, 0.48, 2.8),
      darkMetalMat,
      viaductFootingMatrices.length
    );
    viaductFootingMatrices.forEach((m, idx) => footInst.setMatrixAt(idx, m));
    footInst.instanceMatrix.needsUpdate = true;
    footInst.computeBoundingSphere();
    railRoot.add(footInst);
  }
  if (viaductAbutmentMatrices.length > 0) {
    const abInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(10.8, 1, 4.2),
      concreteMat,
      viaductAbutmentMatrices.length
    );
    viaductAbutmentMatrices.forEach((m, idx) => abInst.setMatrixAt(idx, m));
    abInst.instanceMatrix.needsUpdate = true;
    abInst.computeBoundingSphere();
    railRoot.add(abInst);
  }

  // Instanced Overhead Electric Catenary Masts, Portal Crossbeams & Droppers
  if (oheMastMatrices.length > 0) {
    const mastInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.24, 6.45, 0.24), oheMastMat, oheMastMatrices.length);
    oheMastMatrices.forEach((m, idx) => mastInst.setMatrixAt(idx, m));
    mastInst.instanceMatrix.needsUpdate = true;
    mastInst.computeBoundingSphere();
    railRoot.add(mastInst);

    const crossInst = new THREE.InstancedMesh(new THREE.BoxGeometry(10.4, 0.22, 0.22), oheMastMat, oheCrossMatrices.length);
    oheCrossMatrices.forEach((m, idx) => crossInst.setMatrixAt(idx, m));
    crossInst.instanceMatrix.needsUpdate = true;
    crossInst.computeBoundingSphere();
    railRoot.add(crossInst);

    const dropInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 5), oheWireMat, oheDropperMatrices.length);
    oheDropperMatrices.forEach((m, idx) => dropInst.setMatrixAt(idx, m));
    dropInst.instanceMatrix.needsUpdate = true;
    dropInst.computeBoundingSphere();
    railRoot.add(dropInst);
  }

  // 4 Continuous Steel Rails + 4 Continuous Overhead Electric Catenary & Contact Wires across the entire loop!
  for (const pts of railCurvesPts) {
    const rCurve = new THREE.CatmullRomCurve3(pts, true);
    railRoot.add(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 192, 0.11, 4, true), railSteelMat));
  }
  for (const wirePts of [oheContactUpPts, oheCatenaryUpPts, oheContactDownPts, oheCatenaryDownPts]) {
    const wCurve = new THREE.CatmullRomCurve3(wirePts, true);
    railRoot.add(new THREE.Mesh(new THREE.TubeGeometry(wCurve, 180, 0.042, 3, true), oheWireMat));
  }

  // ---- HIGH-CLEARANCE (+9.2m) ELEVATED STEEL ARCH RAILWAY BRIDGES OVER WEST RIVER & EAST CANAL ----
  // Wide unobstructed 44m boat navigation channels underneath — abutments stop strictly UNDER the steel deck (ZERO rail blockage!)
  for (const br of RAILWAY_HIGH_BRIDGES) {
    const brGrp = new THREE.Group();
    brGrp.position.set(br.centerX, 0, br.centerZ);
    const spanW = br.flatHalfSpanM * 2 + 2;
    const deckY = br.deckY;
    const deck = new THREE.Mesh(new THREE.BoxGeometry(spanW, 0.72, 11.4), darkMetalMat);
    deck.position.set(0, deckY - 0.42, 0);
    deck.castShadow = true;
    brGrp.add(deck);

    // Massive concrete bank abutments strictly UNDERNEATH bridge deck soffit & outside navigable boat channel!
    for (const ax of [-spanW * 0.48, spanW * 0.48]) {
      const abutTopY = deckY - 0.78;
      const abutH = Math.max(1.2, abutTopY + 1.2);
      const abutment = new THREE.Mesh(new THREE.BoxGeometry(3.8, abutH, 12.2), concreteMat);
      abutment.position.set(ax, abutTopY - abutH * 0.5, 0);
      abutment.castShadow = true;
      brGrp.add(abutment);
    }

    for (const sz of [-5.4, 5.4]) {
      const girder = new THREE.Mesh(new THREE.BoxGeometry(spanW, 1.5, 0.55), steelMat);
      girder.position.set(0, deckY + 0.65, sz);
      brGrp.add(girder);
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(spanW * 0.44, 0.46, 8, 24, Math.PI),
        redMat
      );
      arch.position.set(0, deckY + 0.55, sz);
      brGrp.add(arch);
      for (let px = -18; px <= 18; px += 6) {
        const h = Math.sqrt(Math.max(1, (spanW * 0.44) ** 2 - px * px));
        const strut = new THREE.Mesh(new THREE.BoxGeometry(0.3, h, 0.3), steelMat);
        strut.position.set(px, deckY + 0.55 + h * 0.5, sz);
        brGrp.add(strut);
      }
    }
    // Overhead cross-bracing struts linking left & right arches
    for (const bx of [-12, 0, 12]) {
      const h = Math.sqrt(Math.max(1, (spanW * 0.44) ** 2 - bx * bx));
      const cross = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 11.0), steelMat);
      cross.position.set(bx, deckY + 0.55 + h, 0);
      brGrp.add(cross);
    }
    // Navigation clearance marker on bridge side ("9.2m CLEARANCE")
    const clearSignTex = makeSignTexture(br.labelMl, 'HIGH CLEARANCE · 9.2m BOAT CHANNEL', '#0f172a', '#38bdf8');
    texturesToDispose.push(clearSignTex);
    const clearSign = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 1.4, 0.2),
      new THREE.MeshStandardMaterial({ map: clearSignTex, roughness: 0.3 })
    );
    clearSign.position.set(0, deckY - 0.1, -6.1);
    brGrp.add(clearSign);
    railRoot.add(brGrp);
  }

  // ---- TWIN SEPARATE PARALLEL LIT TUNNELS (ONE BORE PER TRACK · 96m EXTENDED LENGTH · WARM CEILING LAMPS!) ----
  const twinPortalShape = new THREE.Shape();
  twinPortalShape.moveTo(-11.4, 0);
  twinPortalShape.lineTo(11.4, 0);
  twinPortalShape.lineTo(11.4, 10.2);
  twinPortalShape.quadraticCurveTo(0, 13.0, -11.4, 10.2);
  twinPortalShape.closePath();

  // Separate Left Bore (Down-Line: x = -3.45) & Right Bore (Up-Line: x = +3.45) separated by solid stone center pier!
  const boreRadius = 2.65;
  const boreSpringY = 3.2;
  for (const boreCenterX of [-3.35, 3.35]) {
    const boreHole = new THREE.Path();
    boreHole.moveTo(boreCenterX - boreRadius, 0);
    boreHole.lineTo(boreCenterX - boreRadius, boreSpringY);
    boreHole.absarc(boreCenterX, boreSpringY, boreRadius, Math.PI, 0, true);
    boreHole.lineTo(boreCenterX + boreRadius, 0);
    boreHole.closePath();
    twinPortalShape.holes.push(boreHole);
  }

  const portalExtrudeGeo = new THREE.ExtrudeGeometry(twinPortalShape, {
    depth: 2.6,
    bevelEnabled: true,
    bevelThickness: 0.25,
    bevelSize: 0.22,
    bevelSegments: 2,
    curveSegments: 18,
  });
  portalExtrudeGeo.translate(0, 0, -1.3);

  const tunnelLinerMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const tunnelLampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const tunnelStripMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

  for (const tun of RAILWAY_WORLD_SPEC.tunnels) {
    const pMid = sampleRailwayLoop(tun.trackU);
    const tunnelGroup = new THREE.Group();
    tunnelGroup.position.set(pMid.x, 0, pMid.z);
    tunnelGroup.rotation.y = pMid.heading;

    const tunnelLen = 96; // Extended twin-bore tunnel length!
    for (const pz of [-tunnelLen * 0.5, tunnelLen * 0.5]) {
      const portal = new THREE.Mesh(portalExtrudeGeo, tunnelStoneMat);
      portal.position.set(0, 0, pz);
      portal.castShadow = true;
      tunnelGroup.add(portal);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(23.6, 0.95, 3.0), concreteMat);
      cap.position.set(0, 11.2, pz);
      tunnelGroup.add(cap);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.38, 2.8), yellowMat);
      stripe.position.set(0, 10.2, pz);
      tunnelGroup.add(stripe);
    }

    // Two distinct parallel vaulted concrete bores + solid center dividing wall (ZERO dynamic PointLights to prevent WebGL shader recompile!)
    const centerDivider = new THREE.Mesh(new THREE.BoxGeometry(1.35, 6.2, tunnelLen), tunnelLinerMat);
    centerDivider.position.set(0, 3.1, 0);
    tunnelGroup.add(centerDivider);

    const lampGeoShared = new THREE.BoxGeometry(0.95, 0.16, 2.4);
    const lampPositions: Array<[number, number, number]> = [];
    for (const boreX of [-3.35, 3.35]) {
      const boreVault = new THREE.Mesh(
        new THREE.CylinderGeometry(boreRadius + 0.08, boreRadius + 0.08, tunnelLen, 14, 1, true, 0, Math.PI),
        tunnelLinerMat
      );
      boreVault.rotation.z = Math.PI / 2;
      boreVault.rotation.x = Math.PI / 2;
      boreVault.position.set(boreX, boreSpringY, 0);
      tunnelGroup.add(boreVault);

      // Collect overhead interior ceiling light positions for a single InstancedMesh!
      for (let lz = -tunnelLen * 0.44; lz <= tunnelLen * 0.44; lz += 12) {
        lampPositions.push([boreX, boreSpringY + boreRadius - 0.14, lz]);
      }
      // Subtle glowing yellow reflective side safety strip along tunnel walls
      const safetyRail = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, tunnelLen - 2), tunnelStripMat);
      safetyRail.position.set(boreX + (boreX < 0 ? -boreRadius + 0.12 : boreRadius - 0.12), 1.35, 0);
      tunnelGroup.add(safetyRail);
    }
    const lampInst = new THREE.InstancedMesh(lampGeoShared, tunnelLampMat, lampPositions.length);
    const _tDummy = new THREE.Object3D();
    for (let li = 0; li < lampPositions.length; li++) {
      const [lx, ly, lz] = lampPositions[li];
      _tDummy.position.set(lx, ly, lz);
      _tDummy.rotation.set(0, 0, 0);
      _tDummy.scale.set(1, 1, 1);
      _tDummy.updateMatrix();
      lampInst.setMatrixAt(li, _tDummy.matrix);
    }
    lampInst.instanceMatrix.needsUpdate = true;
    tunnelGroup.add(lampInst);

    // Outer side walls enclosing the twin bores
    for (const sx of [-1, 1] as const) {
      const outerWall = new THREE.Mesh(new THREE.BoxGeometry(1.2, 4.6, tunnelLen), tunnelLinerMat);
      outerWall.position.set(sx * 6.5, 2.3, 0);
      tunnelGroup.add(outerWall);
    }

    // Extended lush mountain ridge mantle arching cleanly over the entire 96m twin tunnel
    const hillDomeGeo = new THREE.SphereGeometry(28, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.52);
    for (const rz of [-24, 0, 24]) {
      const ridge = new THREE.Mesh(hillDomeGeo, mountainGreenMat);
      ridge.scale.set(1.26, 0.72, 1.15);
      ridge.position.set(0, 10.6, rz);
      tunnelGroup.add(ridge);
    }
    for (const sx of [-1, 1] as const) {
      const flank = new THREE.Mesh(hillDomeGeo, mountainGreenMat);
      flank.scale.set(0.95, 0.68, 1.85);
      flank.position.set(sx * 19.5, -0.4, 0);
      tunnelGroup.add(flank);
    }
    railRoot.add(tunnelGroup);
  }

  // ---- ENLARGED KUNNUMMAL MOUNTAIN: WINDING SPIRAL ROAD + TREKKING TRAIL + SUMMIT BAMBOO HUT VILLAGE + CLIFF SAFETY WALLS! ----
  // Uses merged BufferGeometry ribbons & InstancedMeshes (~10 draw calls instead of 320!) for zero-crash 60 FPS performance!
  {
    const mtnGroup = new THREE.Group();
    const { centerX, centerZ, baseRadiusM, summitRadiusM, summitY, bambooHuts } = KUNNUMMAL_MOUNTAIN_SPEC;
    mtnGroup.position.set(centerX, 0, centerZ);

    const mtnSoilMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.93 });
    const mtnRockMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 });
    const spiralRoadMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.86, side: THREE.DoubleSide });
    const trekTrailMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.94 });
    const safetyWallMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.8, side: THREE.DoubleSide });
    const bambooWallMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.82 });
    const bambooPoleMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.78 });
    const thatchRoofMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.92 });
    const lanternMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    // Sculpted layered frustum mountain body (7 clean tiers matching getKunnummalMountainElevationAt!)
    const tiers = 7;
    for (let ti = 0; ti < tiers; ti++) {
      const u0 = ti / tiers;
      const u1 = (ti + 1) / tiers;
      const r0 = baseRadiusM - (baseRadiusM - summitRadiusM) * u0;
      const r1 = baseRadiusM - (baseRadiusM - summitRadiusM) * u1;
      const y0 = summitY * (0.5 - 0.5 * Math.cos(Math.PI * u0));
      const y1 = summitY * (0.5 - 0.5 * Math.cos(Math.PI * u1));
      const h = Math.max(0.4, y1 - y0);
      const tierMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(r1, r0, h + 0.35, 24),
        ti % 3 === 0 ? mtnRockMat : mtnSoilMat
      );
      tierMesh.position.set(0, y0 + h * 0.5 - 0.1, 0);
      mtnGroup.add(tierMesh);
    }

    // Flat landscaped emerald Summit Village Plateau (+26.0m)
    const summitDeck = new THREE.Mesh(
      new THREE.CylinderGeometry(summitRadiusM, summitRadiusM + 0.8, 0.5, 24),
      mtnSoilMat
    );
    summitDeck.position.set(0, summitY - 0.25, 0);
    mtnGroup.add(summitDeck);

    // SINGLE MERGED RIBBON for Winding Spiral Road Deck + SINGLE MERGED RIBBON for Outer Cliff Safety Guardrail (2 draw calls total!)
    const sSamples = KUNNUMMAL_SPIRAL_SAMPLES;
    const hw = KUNNUMMAL_MOUNTAIN_SPEC.spiralRoadHalfWidthM;
    const roadPos: number[] = [];
    const roadIdx: number[] = [];
    const guardPos: number[] = [];
    const guardIdx: number[] = [];
    for (let i = 0; i < sSamples.length; i++) {
      const p = sSamples[i];
      const lx = p.x - centerX;
      const lz = p.z - centerZ;
      const radLen = Math.hypot(lx, lz) || 1;
      const rx = lx / radLen;
      const rz = lz / radLen;
      // Inner edge -> Outer edge of Spiral Road deck
      roadPos.push(
        lx - rx * hw, p.y + 0.04, lz - rz * hw,
        lx + rx * hw, p.y + 0.04, lz + rz * hw
      );
      // Outer Cliff Safety Wall ribbon (bottom -> top)
      const ox = lx + rx * (hw - 0.22);
      const oz = lz + rz * (hw - 0.22);
      guardPos.push(
        ox, p.y - 0.05, oz,
        ox, p.y + 1.15, oz
      );
      if (i < sSamples.length - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        roadIdx.push(a, c, b, b, c, d);
        guardIdx.push(a, c, b, b, c, d);
      }
    }
    const spiralRoadGeo = new THREE.BufferGeometry();
    spiralRoadGeo.setAttribute('position', new THREE.Float32BufferAttribute(roadPos, 3));
    spiralRoadGeo.setIndex(roadIdx);
    spiralRoadGeo.computeVertexNormals();
    mtnGroup.add(new THREE.Mesh(spiralRoadGeo, spiralRoadMat));

    const spiralGuardGeo = new THREE.BufferGeometry();
    spiralGuardGeo.setAttribute('position', new THREE.Float32BufferAttribute(guardPos, 3));
    spiralGuardGeo.setIndex(guardIdx);
    spiralGuardGeo.computeVertexNormals();
    mtnGroup.add(new THREE.Mesh(spiralGuardGeo, safetyWallMat));

    // Scenic Trekking Footpath (ട്രെക്കിംഗ് പാത) — single InstancedMesh (1 draw call!)
    const trekAng = KUNNUMMAL_MOUNTAIN_SPEC.trekAngleRad;
    const trekCount = 22;
    const trekInst = new THREE.InstancedMesh(new THREE.BoxGeometry(4.6, 0.26, 2.4), trekTrailMat, trekCount);
    const _mDummy = new THREE.Object3D();
    for (let s = 0; s < trekCount; s++) {
      const t = s / (trekCount - 1);
      const r = baseRadiusM - 2 - (baseRadiusM - summitRadiusM - 2) * t;
      const u = (baseRadiusM - r) / Math.max(1, baseRadiusM - summitRadiusM);
      const sy = summitY * (0.5 - 0.5 * Math.cos(Math.PI * Math.max(0, Math.min(1, u))));
      _mDummy.position.set(Math.cos(trekAng) * r, sy + 0.08, Math.sin(trekAng) * r);
      _mDummy.rotation.set(0, -trekAng + Math.PI * 0.5, 0);
      _mDummy.scale.set(1, 1, 1);
      _mDummy.updateMatrix();
      trekInst.setMatrixAt(s, _mDummy.matrix);
    }
    trekInst.instanceMatrix.needsUpdate = true;
    mtnGroup.add(trekInst);

    // Solid Stone Safety Guard Wall encircling Summit Village rim — single InstancedMesh (1 draw call!)
    const topRoad = KUNNUMMAL_SPIRAL_SAMPLES[KUNNUMMAL_SPIRAL_SAMPLES.length - 1];
    const rimSegs = 36;
    const rimAngles: number[] = [];
    for (let i = 0; i < rimSegs; i++) {
      const aMid = ((i + 0.5) / rimSegs) * Math.PI * 2;
      const wx = centerX + Math.cos(aMid) * (summitRadiusM - 0.45);
      const wz = centerZ + Math.sin(aMid) * (summitRadiusM - 0.45);
      const nearRoadGate = Math.hypot(wx - topRoad.x, wz - topRoad.z) < 6.5;
      let trekDiff = Math.abs(aMid - trekAng);
      if (trekDiff > Math.PI) trekDiff = Math.PI * 2 - trekDiff;
      const nearTrekGate = trekDiff * summitRadiusM < 4.0;
      if (!nearRoadGate && !nearTrekGate) rimAngles.push(aMid);
    }
    if (rimAngles.length > 0) {
      const segW = 2 * (summitRadiusM - 0.45) * Math.sin(Math.PI / rimSegs) + 0.25;
      const rimInst = new THREE.InstancedMesh(new THREE.BoxGeometry(segW, 1.45, 0.55), safetyWallMat, rimAngles.length);
      for (let i = 0; i < rimAngles.length; i++) {
        const aMid = rimAngles[i];
        _mDummy.position.set(
          Math.cos(aMid) * (summitRadiusM - 0.45),
          summitY + 0.72,
          Math.sin(aMid) * (summitRadiusM - 0.45)
        );
        _mDummy.rotation.set(0, -aMid + Math.PI * 0.5, 0);
        _mDummy.scale.set(1, 1, 1);
        _mDummy.updateMatrix();
        rimInst.setMatrixAt(i, _mDummy.matrix);
      }
      rimInst.instanceMatrix.needsUpdate = true;
      mtnGroup.add(rimInst);
    }

    // Summit Village: 3 Strictly Aniconic Kerala Bamboo Huts (shared geometries!)
    const hutPlinthGeo = new THREE.BoxGeometry(5.6, 0.55, 5.2);
    const hutCabinGeo = new THREE.BoxGeometry(4.4, 2.6, 3.8);
    const hutPostGeo = new THREE.CylinderGeometry(0.11, 0.12, 2.6, 6);
    const hutRoofGeo = new THREE.ConeGeometry(4.35, 2.35, 4);
    const hutLanternGeo = new THREE.SphereGeometry(0.2, 6, 6);
    for (const hut of bambooHuts) {
      const hGrp = new THREE.Group();
      hGrp.position.set(hut.offsetX, summitY, hut.offsetZ);
      hGrp.rotation.y = hut.rotY;

      const plinth = new THREE.Mesh(hutPlinthGeo, bambooPoleMat);
      plinth.position.y = 0.275;
      hGrp.add(plinth);
      const cabin = new THREE.Mesh(hutCabinGeo, bambooWallMat);
      cabin.position.set(0, 1.85, -0.35);
      hGrp.add(cabin);
      for (const px of [-2.4, 2.4]) {
        const post = new THREE.Mesh(hutPostGeo, bambooPoleMat);
        post.position.set(px, 1.85, 2.25);
        hGrp.add(post);
      }
      const roof = new THREE.Mesh(hutRoofGeo, thatchRoofMat);
      roof.position.set(0, 4.25, 0.15);
      roof.rotation.y = Math.PI * 0.25;
      hGrp.add(roof);
      const lantern = new THREE.Mesh(hutLanternGeo, lanternMat);
      lantern.position.set(0, 2.75, 2.15);
      hGrp.add(lantern);

      mtnGroup.add(hGrp);
    }

    // Summit Village Welcome Signboard (crisp centered full text!)
    const summitSignTex = makeSignTexture('കുന്നുമ്മൽ മലമുകൾ ഗ്രാമം', 'SUMMIT BAMBOO VILLAGE · SAFE VIEWPOINT', '#064e3b', '#fde68a');
    texturesToDispose.push(summitSignTex);
    const summitSign = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 1.8, 0.26),
      new THREE.MeshStandardMaterial({ map: summitSignTex, roughness: 0.35 })
    );
    summitSign.position.set(0, summitY + 2.6, 0);
    mtnGroup.add(summitSign);

    railRoot.add(mtnGroup);
  }

  // ---- AL-BAYAN TOWNSHIP OVERBRIDGE OVER EAST RAILWAY TRACK (x = 372, z = 80, deckY = +7.8m — MERGED RIBBONS, ~7 DRAW CALLS!) ----
  {
    const obGroup = new THREE.Group();
    const { centerX, centerZ, flatHalfSpanX, rampSpanX, halfWidthZ } = AL_BAYAN_OVERBRIDGE_SPEC;
    const totalHalfSpan = flatHalfSpanX + rampSpanX;
    const stepX = 4.0;
    const bridgeDeckMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.84, side: THREE.DoubleSide });
    const bridgeParapetMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7, side: THREE.DoubleSide });
    const bridgeAccentMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.4, side: THREE.DoubleSide });
    const bridgeLampMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });

    const xs: number[] = [];
    for (let x = centerX - totalHalfSpan; x <= centerX + totalHalfSpan + 0.01; x += stepX) {
      xs.push(Math.min(centerX + totalHalfSpan, x));
    }

    // Continuous merged Deck ribbon + Left/Right Parapet ribbons + Accent Top Rails (5 draw calls total!)
    const dPos: number[] = [];
    const dIdx: number[] = [];
    const pLPos: number[] = [];
    const pRPos: number[] = [];
    const pIdx: number[] = [];
    const pierSpecs: Array<{ x: number; y: number; z: number }> = [];
    const lampSpecs: Array<{ x: number; y: number; z: number }> = [];

    for (let i = 0; i < xs.length; i++) {
      const x = xs[i];
      const y = getAlBayanOverbridgeElevationAt(x, centerZ).y;
      dPos.push(
        x, y, centerZ - halfWidthZ,
        x, y, centerZ + halfWidthZ
      );
      pLPos.push(
        x, y - 0.55, centerZ - halfWidthZ,
        x, y + 1.1, centerZ - halfWidthZ
      );
      pRPos.push(
        x, y - 0.55, centerZ + halfWidthZ,
        x, y + 1.1, centerZ + halfWidthZ
      );
      if (i < xs.length - 1) {
        const a = i * 2;
        const b = a + 1;
        const c = a + 2;
        const d = a + 3;
        dIdx.push(a, c, b, b, c, d);
        pIdx.push(a, c, b, b, c, d);
      }
      const distFromTrackCenter = Math.abs(x - centerX);
      if (y > 1.8 && distFromTrackCenter > 11.5 && i % 4 === 0) {
        pierSpecs.push({ x, y, z: centerZ - 4.2 });
        pierSpecs.push({ x, y, z: centerZ + 4.2 });
      }
      if (i % 5 === 0) {
        lampSpecs.push({ x, y, z: centerZ - (halfWidthZ - 0.25) });
        lampSpecs.push({ x, y, z: centerZ + (halfWidthZ - 0.25) });
      }
    }

    const deckGeo = new THREE.BufferGeometry();
    deckGeo.setAttribute('position', new THREE.Float32BufferAttribute(dPos, 3));
    deckGeo.setIndex(dIdx);
    deckGeo.computeVertexNormals();
    obGroup.add(new THREE.Mesh(deckGeo, bridgeDeckMat));

    // Underside soffit ribbon so bridge looks thick & solid from track level below
    const soffitMesh = new THREE.Mesh(deckGeo, bridgeAccentMat);
    soffitMesh.position.y = -0.52;
    obGroup.add(soffitMesh);

    const pLGeo = new THREE.BufferGeometry();
    pLGeo.setAttribute('position', new THREE.Float32BufferAttribute(pLPos, 3));
    pLGeo.setIndex(pIdx);
    pLGeo.computeVertexNormals();
    obGroup.add(new THREE.Mesh(pLGeo, bridgeParapetMat));

    const pRGeo = new THREE.BufferGeometry();
    pRGeo.setAttribute('position', new THREE.Float32BufferAttribute(pRPos, 3));
    pRGeo.setIndex(pIdx);
    pRGeo.computeVertexNormals();
    obGroup.add(new THREE.Mesh(pRGeo, bridgeParapetMat));

    const _obDummy = new THREE.Object3D();
    if (pierSpecs.length > 0) {
      const pierInst = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 1, 1.4), concreteMat, pierSpecs.length);
      for (let i = 0; i < pierSpecs.length; i++) {
        const ps = pierSpecs[i];
        _obDummy.position.set(ps.x, ps.y * 0.5 - 0.25, ps.z);
        _obDummy.rotation.set(0, 0, 0);
        _obDummy.scale.set(1, ps.y, 1);
        _obDummy.updateMatrix();
        pierInst.setMatrixAt(i, _obDummy.matrix);
      }
      pierInst.instanceMatrix.needsUpdate = true;
      obGroup.add(pierInst);
    }

    if (lampSpecs.length > 0) {
      const poleInst = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 6), steelMat, lampSpecs.length);
      const bulbInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.22, 6, 6), bridgeLampMat, lampSpecs.length);
      for (let i = 0; i < lampSpecs.length; i++) {
        const ls = lampSpecs[i];
        _obDummy.position.set(ls.x, ls.y + 2.4, ls.z);
        _obDummy.rotation.set(0, 0, 0);
        _obDummy.scale.set(1, 1, 1);
        _obDummy.updateMatrix();
        poleInst.setMatrixAt(i, _obDummy.matrix);
        _obDummy.position.set(ls.x, ls.y + 4.2, ls.z);
        _obDummy.updateMatrix();
        bulbInst.setMatrixAt(i, _obDummy.matrix);
      }
      poleInst.instanceMatrix.needsUpdate = true;
      bulbInst.instanceMatrix.needsUpdate = true;
      obGroup.add(poleInst, bulbInst);
    }

    // Raised Pedestrian Footpaths (ഫുട്പാത്ത്) along both edges of the Al-Bayan Overbridge deck
    const obFootpathMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.78 });
    for (const sgn of [-1, 1] as const) {
      const fpX = centerX;
      const fpZ = centerZ + sgn * (halfWidthZ - 0.95);
      const fpTop = new THREE.Mesh(
        new THREE.BoxGeometry(AL_BAYAN_OVERBRIDGE_SPEC.flatHalfSpanX * 2, 0.16, 1.35),
        obFootpathMat
      );
      fpTop.position.set(fpX, AL_BAYAN_OVERBRIDGE_SPEC.deckY + 0.09, fpZ);
      obGroup.add(fpTop);
    }

    // Overhead Portal Gantry Sign mounted ON TOP of the Bridge Deck (NEVER underneath the bridge!)
    // Faces both Westbound and Eastbound drivers & pedestrians crossing over the bridge!
    const obSignTex = makeSignTexture('അൽ ബയാൻ ടൗൺഷിപ്പ് ഓവർ ബ്രിഡ്ജ്', 'AL-BAYAN OVERBRIDGE · ഫുട്പാത്ത് & സുരക്ഷിത പാലം', '#064e3b', '#fbbf24');
    texturesToDispose.push(obSignTex);
    const obGantryMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.55, roughness: 0.35 });
    const obSignMat = new THREE.MeshStandardMaterial({
      map: obSignTex,
      emissiveMap: obSignTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.38,
      roughness: 0.3,
    });
    const gantryY = AL_BAYAN_OVERBRIDGE_SPEC.deckY;
    for (const sgn of [-1, 1] as const) {
      const gPost = new THREE.Mesh(new THREE.BoxGeometry(0.42, 6.2, 0.42), obGantryMat);
      gPost.position.set(centerX, gantryY + 3.1, centerZ + sgn * (halfWidthZ - 0.25));
      obGroup.add(gPost);
    }
    const gCrossBeam = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, halfWidthZ * 2), obGantryMat);
    gCrossBeam.position.set(centerX, gantryY + 6.05, centerZ);
    obGroup.add(gCrossBeam);
    const obBoardBacking = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.48, 9.6), obGantryMat);
    obBoardBacking.position.set(centerX, gantryY + 5.25, centerZ);
    obGroup.add(obBoardBacking);
    for (const faceDir of [-1, 1] as const) {
      const obFace = new THREE.Mesh(new THREE.PlaneGeometry(9.3, 1.36), obSignMat);
      obFace.position.set(centerX + faceDir * 0.16, gantryY + 5.25, centerZ);
      obFace.rotation.y = faceDir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      obGroup.add(obFace);
    }

    railRoot.add(obGroup);
  }

  // ---- 2 REALISTIC WALK-THROUGH PASSENGER RAILWAY STATIONS (ROAD -> STATION BUILDING -> PLATFORM -> TRACK!) ----
  const sharedStationDeskMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.4 });
  const sharedAtmBodyMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.4 });
  const sharedAtmScreenMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const sharedAtmRingMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide });
  for (const st of RAILWAY_WORLD_SPEC.stations) {
    const p = sampleRailwayLoop(st.trackU);
    const stGroup = new THREE.Group();
    stGroup.position.set(st.platformX, 0, st.platformZ);
    // Align local +Z with track tangent, local +X with INWARD city-facing normal (nx, nz), local -X toward track!
    const localRotY = Math.atan2(p.tx, p.tz);
    stGroup.rotation.y = localRotY;

    // Note: in Three.js with rotation.y = atan2(tx, tz), local +Z = (tx, tz) and local +X = (tz, -tx) = (-nx, -nz) (OUTWARD toward track!)
    // Therefore: local -X points INWARD toward city road, local +X points OUTWARD toward the Up-line track!
    // 1. Raised Trackside Concrete Boarding Platform (facing track on +X side!)
    const plat = new THREE.Mesh(new THREE.BoxGeometry(7.8, 1.05, 52), concreteMat);
    plat.position.set(0, 0.52, 0);
    plat.receiveShadow = true;
    stGroup.add(plat);
    const yellowSafetyEdge = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.08, 52), yellowMat);
    yellowSafetyEdge.position.set(3.65, 0.54, 0);
    stGroup.add(yellowSafetyEdge);

    // Overhead Steel Platform Canopy
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.36, 42), emeraldMat);
    canopy.position.set(-0.2, 5.2, 0);
    stGroup.add(canopy);
    for (let cz = -16; cz <= 16; cz += 8) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 4.4, 8), steelMat);
      col.position.set(-1.2, 2.8, cz);
      stGroup.add(col);
    }

    // 2. WALK-THROUGH STATION CONCOURSE BUILDING (Local x ∈ [-13.5, -4.0] — OPEN Road Entrance & OPEN Platform Exit!)
    const hallFloor = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.22, 22), concreteMat);
    hallFloor.position.set(-8.7, 0.12, 0);
    stGroup.add(hallFloor);
    // Gentle sloped pedestrian ramp inside hall up to platform height (+1.05m)
    const platRamp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.22, 7.6), concreteMat);
    platRamp.position.set(-4.8, 0.55, 0);
    platRamp.rotation.z = 0.28;
    stGroup.add(platRamp);
    // Station Roof & Emerald Fascia
    const hallRoof = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.55, 23.4), emeraldMat);
    hallRoof.position.set(-8.7, 5.4, 0);
    stGroup.add(hallRoof);
    // North & South solid side walls of station hall
    for (const sz of [-10.8, 10.8]) {
      const sideW = new THREE.Mesh(new THREE.BoxGeometry(9.6, 5.2, 0.5), whiteMat);
      sideW.position.set(-8.7, 2.7, sz);
      stGroup.add(sideW);
    }
    // Front (Road-facing x = -13.4) & Rear (Platform-facing x = -4.0) walls WITH WIDE 6.8m OPEN WALK-THROUGH PORTALS!
    for (const wx of [-13.4, -4.0]) {
      for (const wz of [-7.1, 7.1]) {
        const wSeg = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 7.4), whiteMat);
        wSeg.position.set(wx, 2.7, wz);
        stGroup.add(wSeg);
      }
      const header = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.5, 7.6), emeraldMat);
      header.position.set(wx, 4.55, 0);
      stGroup.add(header);
    }
    // Interior Ticket Counter, Waiting Benches & 3D ATM-Style Self-Service Ticket Kiosk!
    const ticketDesk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 5.4), sharedStationDeskMat);
    ticketDesk.position.set(-9.0, 0.65, -7.2);
    stGroup.add(ticketDesk);
    for (const bz of [5.8, 8.2]) {
      const bench = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.52, 0.8), steelMat);
      bench.position.set(-8.8, 0.4, bz);
      stGroup.add(bench);
    }

    // 3D ATM-Style Ticket Machine right beside walk-through concourse exit (approaching auto-prompts destination stop!)
    const atmZone = STATION_PLATFORM_ZONES.find((z) => z.id === st.id);
    if (atmZone) {
      const atmGrp = new THREE.Group();
      atmGrp.position.set(atmZone.kioskX, atmZone.kioskY, atmZone.kioskZ);
      atmGrp.rotation.y = st.id === 'station_north' ? -Math.PI * 0.5 : Math.PI;
      const atmBody = new THREE.Mesh(
        new THREE.BoxGeometry(1.15, 2.15, 0.85),
        sharedAtmBodyMat
      );
      atmBody.position.y = 1.08;
      atmGrp.add(atmBody);
      const atmFrame = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.34, 0.92), emeraldMat);
      atmFrame.position.y = 2.12;
      atmGrp.add(atmFrame);
      const atmScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(0.84, 0.62),
        sharedAtmScreenMat
      );
      atmScreen.position.set(0, 1.48, 0.44);
      atmGrp.add(atmScreen);
      const atmKeypad = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.28), steelMat);
      atmKeypad.position.set(0, 1.02, 0.48);
      atmKeypad.rotation.x = 0.25;
      atmGrp.add(atmKeypad);
      const atmHeaderTex = makeSignTexture('ടിക്കറ്റ് ATM', 'TICKET KIOSK', '#065f46', '#fde68a');
      texturesToDispose.push(atmHeaderTex);
      const atmHeader = new THREE.Mesh(
        new THREE.PlaneGeometry(1.14, 0.3),
        new THREE.MeshBasicMaterial({ map: atmHeaderTex })
      );
      atmHeader.position.set(0, 2.12, 0.47);
      atmGrp.add(atmHeader);
      // Glowing cyan floor ring inviting approach
      const atmRing = new THREE.Mesh(
        new THREE.RingGeometry(1.25, 1.55, 24),
        sharedAtmRingMat
      );
      atmRing.rotation.x = -Math.PI / 2;
      atmRing.position.set(0, 0.26, 1.15);
      atmGrp.add(atmRing);
      railRoot.add(atmGrp);
    }

    // Amrit Bharat Station Entrance Signboard facing the Road (-X) AND Platform Signboard facing the Track (+X)
    const signTex = makeSignTexture(
      st.id === 'station_north' ? 'അമൃത് ഭാരത് · സ്റ്റേഷൻ എ ഈസ്റ്റ് ജംഗ്ഷൻ' : 'അമൃത് ഭാരത് · സ്റ്റേഷൻ ബി സൗത്ത്',
      `റെയിൽവേ സ്റ്റേഷൻ · ${st.shortMl}`,
      '#064e3b',
      '#fbbf24'
    );
    const ledInfoTex = makeSignTexture(
      'പ്ലാറ്റ്ഫോം 1 · ട്രെയിൻ വിവരങ്ങൾ',
      'കൈരളി എക്സ്പ്രസ് · കൃത്യസമയത്ത് · സൗജന്യ വൈ-ഫൈ',
      '#0f172a',
      '#38bdf8'
    );
    texturesToDispose.push(signTex, ledInfoTex);
    const roadBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 1.85, 13.8),
      new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.48 })
    );
    roadBoard.position.set(-13.8, 6.2, 0);
    stGroup.add(roadBoard);
    const platBoard = roadBoard.clone();
    platBoard.position.set(3.0, 5.6, 0);
    stGroup.add(platBoard);

    // Amrit Bharat Modern Upgrades: Solar Canopy Trim, Digital LED Board & Accessible Ramp Guide Strip
    const solarArray = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.12, 16.5),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.7 })
    );
    solarArray.position.set(2.8, 6.65, 0);
    solarArray.rotation.z = -0.14;
    stGroup.add(solarArray);

    const ledBoard = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.85, 4.6),
      new THREE.MeshStandardMaterial({ map: ledInfoTex, emissiveMap: ledInfoTex, emissive: 0xffffff, emissiveIntensity: 0.55 })
    );
    ledBoard.position.set(3.15, 4.3, 6.8);
    stGroup.add(ledBoard);

    const tactileRampStrip = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.05, 18.0),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.65 })
    );
    tactileRampStrip.position.set(2.2, 1.07, 0);
    stGroup.add(tactileRampStrip);

    // 3. Station Car Parking Forecourt & Paved Access Road Connecting Cleanly to Nearest City Road!
    const stParking = new THREE.Mesh(new THREE.BoxGeometry(18, 0.12, 26), asphaltMat);
    stParking.position.set(-22.8, 0.06, 0);
    stParking.receiveShadow = true;
    stGroup.add(stParking);
    for (let pz = -8; pz <= 8; pz += 4) {
      const pLine = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.03, 0.18), whiteMat);
      pLine.position.set(-22.8, 0.13, pz);
      stGroup.add(pLine);
    }
    railRoot.add(stGroup);

    // Exact world-space Paved Connecting Road from Station Parking Forecourt directly to City Road Edge!
    const forecourtX = st.buildingX + p.nx * 14;
    const forecourtZ = st.buildingZ + p.nz * 14;
    const rdx = st.roadConnectX - forecourtX;
    const rdz = st.roadConnectZ - forecourtZ;
    const rLen = Math.hypot(rdx, rdz);
    const connRoad = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.1, rLen + 6), asphaltMat);
    connRoad.position.set((forecourtX + st.roadConnectX) * 0.5, 0.04, (forecourtZ + st.roadConnectZ) * 0.5);
    connRoad.rotation.y = Math.atan2(rdx, rdz);
    connRoad.receiveShadow = true;
    railRoot.add(connRoad);
  }

  // ---- DEDICATED CARGO & FUEL LOGISTICS YARD (Cleanly West of West Straight Corridor!) ----
  const yardGroup = new THREE.Group();
  yardGroup.position.set(RAILWAY_WORLD_SPEC.cargoYardX, 0, RAILWAY_WORLD_SPEC.cargoYardZ);
  const yardPad = new THREE.Mesh(new THREE.BoxGeometry(56, 0.16, 42), concreteMat);
  yardPad.position.set(0, 0.08, 0);
  yardGroup.add(yardPad);

  for (let ti = 0; ti < 3; ti++) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 9.2, 20), whiteMat);
    tank.position.set(-14 + ti * 13, 4.7, -11);
    tank.castShadow = true;
    yardGroup.add(tank);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(4.68, 4.68, 1.4, 20), yellowMat);
    band.position.set(-14 + ti * 13, 5.8, -11);
    yardGroup.add(band);
  }
  const gantrySpan = new THREE.Mesh(new THREE.BoxGeometry(24, 1.1, 2.4), yellowMat);
  gantrySpan.position.set(4, 8.8, 7);
  yardGroup.add(gantrySpan);
  for (const gx of [-7, 15]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8.8, 1.2), darkMetalMat);
    leg.position.set(gx, 4.4, 7);
    yardGroup.add(leg);
  }
  const yardSignTex = makeSignTexture('CARGO & FUEL YARD', 'OIL TANKER LOGISTICS · PETROL SUPPLY', '#7c2d12', '#facc15');
  texturesToDispose.push(yardSignTex);
  const yardSign = new THREE.Mesh(
    new THREE.BoxGeometry(16, 2.4, 0.3),
    new THREE.MeshStandardMaterial({ map: yardSignTex, roughness: 0.35 })
  );
  yardSign.position.set(4, 10.6, 7);
  yardGroup.add(yardSign);

  const supplyTruck = new THREE.Group();
  supplyTruck.position.set(-18, 0.16, 12);
  const truckCab = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.2, 2.6), redMat);
  truckCab.position.set(0, 1.5, 4.2);
  supplyTruck.add(truckCab);
  const truckWind = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.85, 0.14), terminalGlassMat);
  truckWind.position.set(0, 1.95, 5.52);
  supplyTruck.add(truckWind);
  const truckTank = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 7.2, 16), steelMat);
  truckTank.rotation.x = Math.PI / 2;
  truckTank.position.set(0, 1.95, -0.8);
  supplyTruck.add(truckTank);
  yardGroup.add(supplyTruck);
  railRoot.add(yardGroup);

  // ---- LIVE ARTICULATED PASSENGER TRAIN (ON INNER UP-LINE TRACK FACING STATION PLATFORMS!) ----
  const passengerTrainCars = [
    buildPassengerTrainUnit(true),
    buildPassengerTrainUnit(false),
    buildPassengerTrainUnit(false),
    buildPassengerTrainUnit(false),
  ];
  for (const car of passengerTrainCars) {
    car.traverse((o) => {
      o.frustumCulled = false;
    });
    railRoot.add(car);
  }

  // ---- SECOND FREQUENT HIGH-SPEED VANDE BHARAT EXPRESS (5-CAR AERODYNAMIC BULLET TRAINSET ON INNER UP-LINE!) ----
  const vandeBharatCars = [
    buildVandeBharatTrainUnit('lead'),
    buildVandeBharatTrainUnit('coach'),
    buildVandeBharatTrainUnit('coach'),
    buildVandeBharatTrainUnit('coach'),
    buildVandeBharatTrainUnit('tail'),
  ];
  for (const car of vandeBharatCars) {
    car.traverse((o) => {
      o.frustumCulled = false;
    });
    railRoot.add(car);
  }

  // ---- SEPARATE GOODS & OIL TANKER TRAIN (ON OUTER DOWN-LINE TRACK!) ----
  const goodsTrainCars = [
    buildGoodsTrainUnit('freight_loco'),
    buildGoodsTrainUnit('oil_tanker'),
    buildGoodsTrainUnit('oil_tanker'),
    buildGoodsTrainUnit('oil_tanker'),
    buildGoodsTrainUnit('oil_tanker'),
    buildGoodsTrainUnit('cargo_flat'),
    buildGoodsTrainUnit('cargo_flat'),
  ];
  for (const car of goodsTrainCars) {
    car.traverse((o) => {
      o.frustumCulled = false;
    });
    railRoot.add(car);
  }

  // ---- SECOND EXPRESS VANDE BHARAT ON OUTER DOWN-LINE (OPPOSITE DIRECTION — FREQUENT BRIDGE CROSSINGS!) ----
  const vandeBharatDownCars = [
    buildVandeBharatTrainUnit('lead'),
    buildVandeBharatTrainUnit('coach'),
    buildVandeBharatTrainUnit('coach'),
    buildVandeBharatTrainUnit('tail'),
  ];
  for (const car of vandeBharatDownCars) {
    car.traverse((o) => {
      o.frustumCulled = false;
    });
    railRoot.add(car);
  }

  root.add(railRoot);
  scene.add(root);

  // Runtime animation state
  let smoothBoomLift = 0;
  let smoothDoorOpen = 0;
  let smoothRearDoorOpen = 0;
  let smoothServiceGateSlide = 0;
  let smoothTugYaw = Math.PI * 0.5;
  let trainU = RAILWAY_WORLD_SPEC.stations[0].trackU;
  let trainDwellTimer = 6.0;
  let lastDockedStationId: string | null = RAILWAY_WORLD_SPEC.stations[0].id;
  let goodsU = 0.62;
  let vandeUpU = (RAILWAY_WORLD_SPEC.stations[0].trackU + 0.5) % 1;
  let vandeDownU = 0.12;

  let manualPassSpeedU = 0;
  let manualGoodsSpeedU = 0.0082;
  let lastHornStationKey = '';

  const carSpacingU = 17.5 / RAILWAY_TOTAL_LENGTH_M;
  const goodsCarSpacingU = 14.8 / RAILWAY_TOTAL_LENGTH_M;

  // Strictly wall-free, open-apron/landside lorry service loops (NEVER crossing southWallZ = -340 or Cargo Hall z = -354 ± 9!)
  const cargoWaypoints = [
    { x: -138, z: -374 },
    { x: -72, z: -374 },
    { x: -72, z: -392 },
    { x: -138, z: -392 },
  ] as const;

  const tankerWaypoints = [
    { x: A.aviationFuelX - 12, z: A.aviationFuelZ - 4 },
    { x: A.terminalX + 58, z: A.terminalZ - 34 },
    { x: A.terminalX - 42, z: A.terminalZ - 34 },
    { x: A.terminalX - 42, z: A.terminalZ - 48 },
    { x: A.aviationFuelX - 12, z: A.terminalZ - 48 },
  ] as const;

  const update: AirportAndRailwayBundle['update'] = ({
    visualElapsed,
    rawDt,
    playerX,
    playerZ,
    onFootMode,
    freeRoam = false,
    trainSnapshotOut,
    trainDriverControl,
  }) => {
    const dt = Math.min(0.1, Math.max(0.001, rawDt));

    // 1. Airport Security Gate Boom Barriers — ALWAYS wide open in Free Roam
    const distToGate = Math.hypot(playerX - A.securityGateX, playerZ - A.securityGateZ);
    const wantBoomOpen = distToGate < 22 || freeRoam;
    if (freeRoam && smoothBoomLift < 1.2) {
      smoothBoomLift = 1.25;
    } else {
      smoothBoomLift = THREE.MathUtils.damp(smoothBoomLift, wantBoomOpen ? 1.25 : 0, 5.5, dt);
    }
    securityBoomLeft.rotation.z = smoothBoomLift;
    securityBoomRight.rotation.z = -smoothBoomLift;

    // Airside Service Gate slides completely open immediately in Free Roam!
    if (freeRoam && smoothServiceGateSlide < 11.2) {
      smoothServiceGateSlide = 11.5;
    } else {
      smoothServiceGateSlide = THREE.MathUtils.damp(smoothServiceGateSlide, freeRoam ? 11.5 : 0, 4.5, dt);
    }
    airsideGateLeaf.position.x = (SW.serviceGateMinX + SW.serviceGateMaxX) * 0.5 + smoothServiceGateSlide;

    // 2. Airport Terminal Front & Rear Sliding Doors + Interior Reveal — ALL open in Free Roam
    const relTermX = playerX - A.terminalX;
    const relTermZ = playerZ - A.terminalZ;
    const nearFrontDoor = Math.abs(relTermX) < 12 && relTermZ > A.terminalDepth * 0.5 - 6 && relTermZ < A.terminalDepth * 0.5 + 12;
    const insideTerminal =
      onFootMode &&
      Math.abs(relTermX) < A.terminalWidth * 0.49 &&
      Math.abs(relTermZ) < A.terminalDepth * 0.49;
    if (freeRoam && smoothDoorOpen < 3.3) {
      smoothDoorOpen = 3.4;
    } else {
      smoothDoorOpen = THREE.MathUtils.damp(smoothDoorOpen, nearFrontDoor || insideTerminal || freeRoam ? 3.4 : 0, 6.5, dt);
    }
    terminalDoorLeft.position.x = -2.2 - smoothDoorOpen;
    terminalDoorRight.position.x = 2.2 + smoothDoorOpen;
    if (freeRoam && smoothRearDoorOpen < 3.3) {
      smoothRearDoorOpen = 3.4;
    } else {
      smoothRearDoorOpen = THREE.MathUtils.damp(smoothRearDoorOpen, freeRoam ? 3.4 : 0, 6.5, dt);
    }
    rearDoorLeft.position.x = -2.2 - smoothRearDoorOpen;
    rearDoorRight.position.x = 2.2 + smoothRearDoorOpen;
    terminalInteriorGroup.visible = insideTerminal || freeRoam;
    terminalExteriorVeil.visible = !insideTerminal && !freeRoam;

    // 3. Airport Ground Support Vehicles
    const bagT = (visualElapsed * 0.085) % 1;
    const bagAng = bagT * Math.PI * 2;
    baggageCart.position.set(A.terminalX + Math.cos(bagAng) * 56, 0.14, A.terminalZ - 26 + Math.sin(bagAng) * 14);
    baggageCart.rotation.y = Math.atan2(-Math.sin(bagAng) * 56, Math.cos(bagAng) * 14);

    const busT = (visualElapsed * 0.06) % 1;
    const busAng = busT * Math.PI * 2;
    shuttleBus.position.set(A.terminalX - 18 + Math.cos(busAng) * 48, 0.14, A.terminalZ + 22 + Math.sin(busAng) * 5);
    shuttleBus.rotation.y = Math.atan2(-Math.sin(busAng) * 48, Math.cos(busAng) * 5);

    // 3b. Animated Air Cargo Container Trucks & Aviation Fuel Tankers servicing Cargo Terminal & Fuel Depot!
    for (const ct of airportCargoTrucks) {
      const u = ((visualElapsed * 0.028) + ct.phase) % 1;
      const segF = u * cargoWaypoints.length;
      const i0 = Math.floor(segF) % cargoWaypoints.length;
      const i1 = (i0 + 1) % cargoWaypoints.length;
      const frac = segF - Math.floor(segF);
      const p0 = cargoWaypoints[i0];
      const p1 = cargoWaypoints[i1];
      ct.mesh.position.set(
        p0.x + (p1.x - p0.x) * frac,
        0.14,
        p0.z + (p1.z - p0.z) * frac
      );
      ct.mesh.rotation.y = Math.atan2(p1.x - p0.x, p1.z - p0.z);
    }

    for (const ft of airportFuelTankers) {
      const u = ((visualElapsed * 0.022) + ft.phase) % 1;
      const segF = u * tankerWaypoints.length;
      const i0 = Math.floor(segF) % tankerWaypoints.length;
      const i1 = (i0 + 1) % tankerWaypoints.length;
      const frac = segF - Math.floor(segF);
      const p0 = tankerWaypoints[i0];
      const p1 = tankerWaypoints[i1];
      ft.mesh.position.set(
        p0.x + (p1.x - p0.x) * frac,
        0.14,
        p0.z + (p1.z - p0.z) * frac
      );
      ft.mesh.rotation.y = Math.atan2(p1.x - p0.x, p1.z - p0.z);
    }

    // 3b. 3 ANIMATED AIRPORT PASSENGER CARS (INCOMING -> CCTV -> 3s DOORWAY PAUSE -> PARKING -> 3s DOORWAY PAUSE -> OUTGOING)
    for (let ci = 0; ci < airportPassengerCars.length; ci++) {
      const car = airportPassengerCars[ci];
      let tCycle = (visualElapsed + car.phaseOffsetSec) % car.totalCycleSec;
      for (let si = 0; si < car.segments.length; si++) {
        const seg = car.segments[si];
        const segTotal = seg.dur + seg.pauseAtEndSec;
        if (tCycle <= segTotal || si === car.segments.length - 1) {
          const frac = seg.dur > 0 ? Math.min(1, tCycle / seg.dur) : 1;
          const cx = seg.x0 + (seg.x1 - seg.x0) * frac;
          const cz = seg.z0 + (seg.z1 - seg.z0) * frac;
          car.mesh.position.set(cx, 0.14, cz);
          const dx = seg.x1 - seg.x0;
          const dz = seg.z1 - seg.z0;
          if (Math.hypot(dx, dz) > 0.1) {
            car.mesh.rotation.y = Math.atan2(dx, dz);
          }
          break;
        }
        tCycle -= segTotal;
      }
    }

    // 4. 4 SIMULTANEOUS DYNAMIC AI AIRPLANES (SMOOTH ANALYTICAL-TANGENT SPLINES + STRAIGHT FRONT-NOSE TOWING!)
    const cycleDuration = 96;
    let activeTugPos: { x: number; z: number; yaw: number } | null = null;
    for (let pi = 0; pi < dynamicPlanes.length; pi++) {
      const pDef = dynamicPlanes[pi];
      const u = ((visualElapsed / cycleDuration) + pDef.phaseOffset) % 1;
      const sample = sampleSmoothPlaneRoute(pDef.routeKeys, u);
      pDef.smoothYaw = dampAngle(pDef.smoothYaw, sample.yaw, 6.2, dt);
      pDef.smoothPitch = THREE.MathUtils.damp(pDef.smoothPitch, sample.pitch, 6.2, dt);
      pDef.smoothRoll = THREE.MathUtils.damp(pDef.smoothRoll, sample.roll, 6.2, dt);

      pDef.mesh.rotation.order = 'YXZ';
      pDef.mesh.position.set(sample.x, sample.y, sample.z);
      pDef.mesh.rotation.set(pDef.smoothPitch, pDef.smoothYaw, pDef.smoothRoll);

      if (sample.reverse && !activeTugPos) {
        // Lock pushback tug coaxially straight ahead of the aircraft's front nose gear with towbar connected!
        const noseDirX = Math.sin(pDef.smoothYaw);
        const noseDirZ = Math.cos(pDef.smoothYaw);
        activeTugPos = {
          x: sample.x + noseDirX * 14.2,
          z: sample.z + noseDirZ * 14.2,
          yaw: pDef.smoothYaw + Math.PI,
        };
      }
    }
    const targetTugX = activeTugPos ? activeTugPos.x : A.terminalX + 54;
    const targetTugZ = activeTugPos ? activeTugPos.z : A.terminalZ - A.terminalDepth * 0.5 - 15;
    const targetTugYaw = activeTugPos ? activeTugPos.yaw : Math.PI * 0.5;
    pushbackTug.position.x = activeTugPos
      ? targetTugX
      : THREE.MathUtils.damp(pushbackTug.position.x || targetTugX, targetTugX, 3.8, dt);
    pushbackTug.position.y = 0.14;
    pushbackTug.position.z = activeTugPos
      ? targetTugZ
      : THREE.MathUtils.damp(pushbackTug.position.z || targetTugZ, targetTugZ, 3.8, dt);
    smoothTugYaw = activeTugPos ? targetTugYaw : dampAngle(smoothTugYaw, targetTugYaw, 4.5, dt);
    pushbackTug.rotation.y = smoothTugYaw;

    // 5. LIVE PASSENGER TRAIN (UNIFORM ARC-LENGTH LOOP — STRAIGHTS + CURVES!)
    let dockedStation: RailwayStationSpec | null = null;
    let trainSpeedU = 0;
    let approachingHorn = false;
    const drivingPass = Boolean(trainDriverControl?.enabled && trainDriverControl.trainType === 'passenger');
    const drivingGoods = Boolean(trainDriverControl?.enabled && trainDriverControl.trainType === 'goods');

    if (drivingPass && trainDriverControl) {
      const targetSpeedU = trainDriverControl.braking ? 0 : trainDriverControl.throttle * 0.022;
      manualPassSpeedU = THREE.MathUtils.damp(manualPassSpeedU, targetSpeedU, trainDriverControl.braking ? 4.5 : 1.8, dt);
      trainSpeedU = manualPassSpeedU;
      trainU = (trainU + trainSpeedU * dt) % 1;
      if (trainSpeedU < 0.002) {
        for (const st of RAILWAY_WORLD_SPEC.stations) {
          let du = Math.abs(trainU - st.trackU);
          if (du > 0.5) du = 1 - du;
          if (du * RAILWAY_TOTAL_LENGTH_M < 28) {
            dockedStation = st;
            break;
          }
        }
      }
    } else if (trainDwellTimer > 0) {
      trainDwellTimer = Math.max(0, trainDwellTimer - dt);
      dockedStation = RAILWAY_WORLD_SPEC.stations.find((s) => s.id === lastDockedStationId) ?? null;
    } else {
      const baseSpeedU = 0.0135; // ~33 m/s scenic express speed
      trainSpeedU = baseSpeedU;
      const nextU = (trainU + trainSpeedU * dt) % 1;

      for (const st of RAILWAY_WORLD_SPEC.stations) {
        let diff = st.trackU - trainU;
        if (diff < -0.5) diff += 1;
        if (diff > 0.5) diff -= 1;
        if (diff > 0.012 && diff < 0.045 && lastHornStationKey !== `${st.id}_${Math.floor(visualElapsed / 25)}`) {
          lastHornStationKey = `${st.id}_${Math.floor(visualElapsed / 25)}`;
          approachingHorn = true;
        }
        if (diff > 0 && diff <= trainSpeedU * dt + 0.002 && st.id !== lastDockedStationId) {
          trainU = st.trackU;
          trainDwellTimer = 12.0;
          lastDockedStationId = st.id;
          dockedStation = st;
          trainSpeedU = 0;
          break;
        }
      }
      if (trainSpeedU > 0) {
        trainU = nextU;
        const lastSt = RAILWAY_WORLD_SPEC.stations.find((s) => s.id === lastDockedStationId);
        if (lastSt) {
          let du = Math.abs(trainU - lastSt.trackU);
          if (du > 0.5) du = 1 - du;
          if (du > 0.04) lastDockedStationId = null;
        }
      }
    }

    for (let ci = 0; ci < passengerTrainCars.length; ci++) {
      const cp = sampleRailwayOffset(trainU - ci * carSpacingU, +halfTrack);
      passengerTrainCars[ci].rotation.order = 'YXZ';
      passengerTrainCars[ci].position.set(cp.x, cp.y + 0.16, cp.z);
      passengerTrainCars[ci].rotation.set(-cp.pitchRad, cp.heading, 0);
    }

    // 5b. HIGH-SPEED VANDE BHARAT EXPRESS ON INNER UP-LINE (KEPT HALF A LOOP CLEAR OF PASSENGER TRAIN!)
    vandeUpU = (trainU + 0.5) % 1;
    for (let vi = 0; vi < vandeBharatCars.length; vi++) {
      const vp = sampleRailwayOffset(vandeUpU - vi * carSpacingU, +halfTrack);
      vandeBharatCars[vi].rotation.order = 'YXZ';
      vandeBharatCars[vi].position.set(vp.x, vp.y + 0.16, vp.z);
      vandeBharatCars[vi].rotation.set(-vp.pitchRad, vp.heading, 0);
    }

    // 6. SEPARATE GOODS & OIL TANKER TRAIN ON PARALLEL OUTER DOWN-LINE TRACK (-2.25m)
    if (drivingGoods && trainDriverControl) {
      const targetG = trainDriverControl.braking ? 0 : trainDriverControl.throttle * 0.017;
      manualGoodsSpeedU = THREE.MathUtils.damp(manualGoodsSpeedU, targetG, trainDriverControl.braking ? 4.2 : 1.5, dt);
    } else {
      manualGoodsSpeedU = 0.0082;
    }
    goodsU = (goodsU - manualGoodsSpeedU * dt + 1) % 1;
    for (let gi = 0; gi < goodsTrainCars.length; gi++) {
      const gp = sampleRailwayOffset(goodsU + gi * goodsCarSpacingU, -halfTrack);
      goodsTrainCars[gi].rotation.order = 'YXZ';
      goodsTrainCars[gi].position.set(gp.x, gp.y + 0.16, gp.z);
      goodsTrainCars[gi].rotation.set(gp.pitchRad, gp.heading + Math.PI, 0);
    }

    // 6b. OPPOSITE-DIRECTION VANDE BHARAT EXPRESS ON OUTER DOWN-LINE (KEPT HALF A LOOP CLEAR OF GOODS TRAIN!)
    vandeDownU = (goodsU + 0.5) % 1;
    for (let di = 0; di < vandeBharatDownCars.length; di++) {
      const dp = sampleRailwayOffset(vandeDownU + di * carSpacingU, -halfTrack);
      vandeBharatDownCars[di].rotation.order = 'YXZ';
      vandeBharatDownCars[di].position.set(dp.x, dp.y + 0.16, dp.z);
      vandeBharatDownCars[di].rotation.set(dp.pitchRad, dp.heading + Math.PI, 0);
    }

    const pLead = sampleRailwayOffset(trainU, +halfTrack);
    const gLead = sampleRailwayOffset(goodsU, -halfTrack);

    if (trainSnapshotOut) {
      const lead = drivingGoods ? gLead : pLead;
      const nextStation =
        dockedStation?.id === 'station_north'
          ? RAILWAY_WORLD_SPEC.stations[1]
          : RAILWAY_WORLD_SPEC.stations[0];

      const etaTo = (st: RailwayStationSpec) => {
        if (dockedStation?.id === st.id) return 0;
        let d = st.trackU - trainU;
        if (d < 0) d += 1;
        return Math.max(1, Math.round(d / 0.0135));
      };

      trainSnapshotOut.x = lead.x;
      trainSnapshotOut.y = lead.y + 0.2;
      trainSnapshotOut.z = lead.z;
      trainSnapshotOut.headingRad = drivingGoods ? lead.heading + Math.PI : lead.heading;
      trainSnapshotOut.trackU = drivingGoods ? goodsU : trainU;
      trainSnapshotOut.dockedStation = dockedStation;
      trainSnapshotOut.nextStation = nextStation;
      trainSnapshotOut.speedMps = (drivingGoods ? manualGoodsSpeedU : trainSpeedU) * RAILWAY_TOTAL_LENGTH_M;
      trainSnapshotOut.etaStationASec = etaTo(RAILWAY_WORLD_SPEC.stations[0]);
      trainSnapshotOut.etaStationBSec = etaTo(RAILWAY_WORLD_SPEC.stations[1]);
      trainSnapshotOut.approachingStationHorn = approachingHorn;
    }
  };

  return {
    root,
    texturesToDispose,
    terminalInteriorGroup,
    terminalExteriorVeil,
    terminalDoorLeft,
    terminalDoorRight,
    securityBoomLeft,
    securityBoomRight,
    update,
  };
}
