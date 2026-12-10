/**
 * Modular 3D World Extension:
 *  1. Expanded Unobstructed North International Airport:
 *     - Main Access Road from city -> Toll-Booth Security Gate (animated boom barriers + CCTV cameras)
 *     - Main Terminal Building with crisp exterior labels: ARRIVALS, DEPARTURES, DOMESTIC
 *     - Large Outdoor Car Parking Lot & 3 Elevated Jet Bridges / Boarding Tunnels
 *     - Walkable Terminal Interior (Strictly Aniconic, ZERO NPCs) with detailed Security Check-In Counters,
 *       Baggage Scanners & Metal Detector Arches revealed only when player enters!
 *     - Airport Ground Support Vehicles (Baggage Carts, Passenger Shuttle Bus, Tow Tug, Airport Fire Truck)
 *     - 4 Simultaneous Dynamic AI Airplanes (Landing -> Taxi -> Gate Boarding -> Pushback -> Takeoff)
 *  2. Complete Railway Network & Fuel Logistics:
 *     - Closed-loop twin-rail track with timber sleepers & gravel ballast
 *     - 2 Arched Rock Mountain Tunnels (East & West flanks — completely clear of North Airport!)
 *     - 2 Distinct Passenger Railway Stations (Station A & Station B) with rideable live Passenger Train
 *     - Dedicated Cargo & Fuel Logistics Yard + Goods Oil Tanker Train + Fuel Tanker Trucks
 */

import * as THREE from 'three';
import {
  AIRPORT_SECURITY_WALL_SPEC,
  AIRPORT_WORLD_SPEC,
  RAILWAY_WORLD_SPEC,
  type RailwayStationSpec,
} from '../../utils/mahalluLoopRoute';
import {
  buildAirportGroundVehicle,
  buildCommercialAirliner,
  buildGoodsTrainUnit,
  buildPassengerTrainUnit,
  buildSculptedCityVehicle,
  createOneWayBlackGlassMaterial,
} from '../../utils/cityVehicleModels3D';

export interface LivePassengerTrainSnapshot {
  x: number;
  y: number;
  z: number;
  headingRad: number;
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
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 42px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, subtitle ? 48 : 64);
    if (subtitle) {
      ctx.fillStyle = accentHex;
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.fillText(subtitle, 256, 94);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getRailPoint(angleRad: number, radiusScale = 1.0): {
  x: number;
  z: number;
  tx: number;
  tz: number;
  heading: number;
} {
  const rx = RAILWAY_WORLD_SPEC.radiusX * radiusScale;
  const rz = RAILWAY_WORLD_SPEC.radiusZ * radiusScale;
  const x = RAILWAY_WORLD_SPEC.centerX + Math.cos(angleRad) * rx;
  const z = RAILWAY_WORLD_SPEC.centerZ + Math.sin(angleRad) * rz;
  const dx = -Math.sin(angleRad) * rx;
  const dz = Math.cos(angleRad) * rz;
  const len = Math.max(0.001, Math.hypot(dx, dz));
  const tx = dx / len;
  const tz = dz / len;
  return { x, z, tx, tz, heading: Math.atan2(tx, tz) };
}

/** Exact point on parallel Up-line (-lateralOffsetM) or Down-line (+lateralOffsetM) of the twin-track railway */
function getRailOffsetPoint(angleRad: number, lateralOffsetM: number): {
  x: number;
  z: number;
  tx: number;
  tz: number;
  nx: number;
  nz: number;
  heading: number;
} {
  const c = getRailPoint(angleRad, 1.0);
  const nx = -c.tz;
  const nz = c.tx;
  return {
    x: c.x + nx * lateralOffsetM,
    z: c.z + nz * lateralOffsetM,
    tx: c.tx,
    tz: c.tz,
    nx,
    nz,
    heading: c.heading,
  };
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
   * 1. EXPANDED UNOBSTRUCTED NORTH AIRPORT COMPLEX
   * ======================================================================== */
  const A = AIRPORT_WORLD_SPEC;
  const airportRoot = new THREE.Group();

  // Wide paved airport island plateau extending cleanly north from the Mahallu
  const apronLand = new THREE.Mesh(
    new THREE.BoxGeometry(360, 1.4, 210),
    new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.94 })
  );
  apronLand.position.set(A.centerX, -0.68, A.centerZ - 12);
  airportRoot.add(apronLand);

  // Vast concrete apron pad for terminal, parking, taxiway, and runway
  const tarmacPad = new THREE.Mesh(new THREE.BoxGeometry(336, 0.14, 152), concreteMat);
  tarmacPad.position.set(A.centerX, 0.04, A.centerZ - 20);
  tarmacPad.receiveShadow = true;
  airportRoot.add(tarmacPad);

  // Main Access Road from City North Roundabout straight to Airport Terminal Forecourt
  const roadLen = Math.abs(A.accessRoadEndZ - A.accessRoadStartZ) + 28;
  const accessRoad = new THREE.Mesh(new THREE.BoxGeometry(15.5, 0.16, roadLen), asphaltMat);
  accessRoad.position.set(A.accessRoadX, 0.06, (A.accessRoadStartZ + A.accessRoadEndZ) * 0.5 - 6);
  accessRoad.receiveShadow = true;
  airportRoot.add(accessRoad);
  // Connecting curved forecourt boulevard from access road across terminal front
  const forecourtRoad = new THREE.Mesh(new THREE.BoxGeometry(142, 0.16, 14), asphaltMat);
  forecourtRoad.position.set(A.terminalX - 10, 0.07, A.terminalZ + 20);
  airportRoot.add(forecourtRoad);
  // Yellow center dashes along access road
  for (let z = A.accessRoadEndZ; z <= A.accessRoadStartZ; z += 7.5) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 3.6), yellowMat);
    dash.position.set(A.accessRoadX, 0.16, z);
    airportRoot.add(dash);
  }

  // ---- TOLL-BOOTH STYLE AIRPORT SECURITY GATE + BOOM BARRIERS + CCTV CAMERAS ----
  const gateGroup = new THREE.Group();
  gateGroup.position.set(A.securityGateX, 0, A.securityGateZ);
  // Overhead steel security gantry roof
  const gantryRoof = new THREE.Mesh(new THREE.BoxGeometry(20.5, 1.2, 6.2), emeraldMat);
  gantryRoof.position.set(0, 5.2, 0);
  gateGroup.add(gantryRoof);
  const secSignTex = makeSignTexture('AIRPORT SECURITY GATE', 'TOLL & CHECKPOINT · CCTV ACTIVE', '#0f172a', '#fbbf24');
  texturesToDispose.push(secSignTex);
  const secSign = new THREE.Mesh(
    new THREE.BoxGeometry(15.2, 1.5, 0.22),
    new THREE.MeshStandardMaterial({ map: secSignTex, roughness: 0.3 })
  );
  secSign.position.set(0, 5.3, 3.16);
  gateGroup.add(secSign);
  const secSignBack = secSign.clone();
  secSignBack.position.z = -3.16;
  secSignBack.rotation.y = Math.PI;
  gateGroup.add(secSignBack);

  // 3 Toll Booth cabins (left, center island, right) with one-way black tinted windows
  for (const bx of [-8.8, 0, 8.8]) {
    const booth = new THREE.Mesh(new THREE.BoxGeometry(2.4, 3.1, 3.8), whiteMat);
    booth.position.set(bx, 1.55, 0);
    booth.castShadow = true;
    gateGroup.add(booth);
    const boothWin = new THREE.Mesh(new THREE.BoxGeometry(2.46, 1.25, 2.8), terminalGlassMat);
    boothWin.position.set(bx, 2.1, 0);
    gateGroup.add(boothWin);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.2, 0.55), steelMat);
    pillar.position.set(bx, 2.6, 2.2);
    gateGroup.add(pillar);
  }

  // Animated Boom Barriers (left & right lanes)
  const makeBoomBarrier = (pivotX: number, dirSign: 1 | -1) => {
    const pivot = new THREE.Group();
    pivot.position.set(pivotX, 1.22, 1.85);
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.25, 0.65), yellowMat);
    housing.position.set(0, -0.55, 0);
    pivot.add(housing);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.16, 0.14), redMat);
    arm.position.set(dirSign * 3.1, 0, 0);
    pivot.add(arm);
    for (let s = 0.8; s <= 5.4; s += 1.4) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.16), whiteMat);
      stripe.position.set(dirSign * s, 0, 0);
      pivot.add(stripe);
    }
    return pivot;
  };
  const securityBoomLeft = makeBoomBarrier(-7.2, 1);
  const securityBoomRight = makeBoomBarrier(7.2, -1);
  gateGroup.add(securityBoomLeft);
  gateGroup.add(securityBoomRight);

  // Pole-mounted CCTV Security Cameras flanking the checkpoint
  for (const cx of [-9.5, 9.5]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 6.4, 8), darkMetalMat);
    pole.position.set(cx, 3.2, 3.4);
    gateGroup.add(pole);
    const camHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.62), whiteMat);
    camHead.position.set(cx, 6.2, 3.65);
    camHead.rotation.x = 0.35;
    camHead.rotation.y = cx > 0 ? -0.35 : 0.35;
    gateGroup.add(camHead);
    const camLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 6, 6),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    camLed.position.set(cx, 6.22, 3.98);
    gateGroup.add(camLed);
  }
  airportRoot.add(gateGroup);

  // ---- MAIN AIRPORT TERMINAL BUILDING (ARRIVALS · DEPARTURES · DOMESTIC + WALKABLE INTERIOR) ----
  const termGroup = new THREE.Group();
  termGroup.position.set(A.terminalX, 0, A.terminalZ);

  // Curved modern roof canopy & structural side walls
  const termRoof = new THREE.Mesh(new THREE.BoxGeometry(A.terminalWidth + 6, 1.35, A.terminalDepth + 6), steelMat);
  termRoof.position.set(0, 10.2, 0);
  termRoof.castShadow = true;
  termGroup.add(termRoof);
  const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(A.terminalWidth + 6.4, 0.45, A.terminalDepth + 6.4), emeraldMat);
  roofTrim.position.set(0, 9.45, 0);
  termGroup.add(roofTrim);

  // Terminal floor slab (polished terrazzo)
  const termFloor = new THREE.Mesh(
    new THREE.BoxGeometry(A.terminalWidth, 0.22, A.terminalDepth),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25 })
  );
  termFloor.position.set(0, 0.14, 0);
  termGroup.add(termFloor);

  // Solid end walls & rear concourse wall (with jet-bridge portals)
  for (const sx of [-A.terminalWidth * 0.5, A.terminalWidth * 0.5]) {
    const endWall = new THREE.Mesh(new THREE.BoxGeometry(0.8, 9.4, A.terminalDepth), whiteMat);
    endWall.position.set(sx, 4.8, 0);
    termGroup.add(endWall);
  }
  const northConcourseWall = new THREE.Mesh(new THREE.BoxGeometry(A.terminalWidth, 9.4, 0.7), whiteMat);
  northConcourseWall.position.set(0, 4.8, -A.terminalDepth * 0.5);
  termGroup.add(northConcourseWall);

  // Front glass curtain wall sections flanking the wide central automatic entrance
  for (const fx of [-27, 27]) {
    const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(34, 8.8, 0.35), terminalGlassMat);
    frontGlass.position.set(fx, 4.6, A.terminalDepth * 0.5);
    termGroup.add(frontGlass);
  }
  const frontTopGlass = new THREE.Mesh(new THREE.BoxGeometry(20, 4.4, 0.35), terminalGlassMat);
  frontTopGlass.position.set(0, 7.0, A.terminalDepth * 0.5);
  termGroup.add(frontTopGlass);

  // Sliding automatic glass entrance doors
  const doorGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    roughness: 0.1,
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

  // Exterior opacity veil over interior when player is outside (matches supermarket interior pattern!)
  const terminalExteriorVeil = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 4.6),
    new THREE.MeshBasicMaterial({ color: 0x0b1220, side: THREE.FrontSide })
  );
  terminalExteriorVeil.position.set(0, 2.4, A.terminalDepth * 0.5 - 0.35);
  termGroup.add(terminalExteriorVeil);

  // Crisp Exterior Section Signboards: ARRIVALS · DEPARTURES · DOMESTIC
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

  // ---- TERMINAL INTERIOR ONLY: DETAILED SECURITY CHECK-IN COUNTERS (ZERO HUMAN NPCs!) ----
  const terminalInteriorGroup = new THREE.Group();
  terminalInteriorGroup.visible = false;

  const counterBodyMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35 });
  const counterTopMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.25 });
  const screenMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.85,
  });

  // 6 Detailed Check-In & Security Counters across the hall
  for (let c = 0; c < 6; c++) {
    const cx = -30 + c * 12;
    const desk = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.15, 1.9), counterBodyMat);
    desk.position.set(cx, 0.72, -3.5);
    terminalInteriorGroup.add(desk);
    const top = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.14, 2.05), counterTopMat);
    top.position.set(cx, 1.34, -3.5);
    terminalInteriorGroup.add(top);
    // Dual computer monitors & baggage scale belt
    for (const mx of [-1.4, 1.4]) {
      const mon = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.5, 0.08), screenMat);
      mon.position.set(cx + mx, 1.72, -3.6);
      terminalInteriorGroup.add(mon);
    }
    const belt = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.38, 1.65), darkMetalMat);
    belt.position.set(cx + 4.4, 0.35, -3.5);
    terminalInteriorGroup.add(belt);
    // Overhead counter number sign
    const numTex = makeSignTexture(`CHECK-IN 0${c + 1}`, 'SECURITY & BAGGAGE', '#0f172a', '#38bdf8');
    texturesToDispose.push(numTex);
    const numBoard = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.95, 0.14),
      new THREE.MeshStandardMaterial({ map: numTex, emissiveMap: numTex, emissive: 0xffffff, emissiveIntensity: 0.5 })
    );
    numBoard.position.set(cx, 3.85, -3.5);
    terminalInteriorGroup.add(numBoard);
  }

  // 3 Security Screening Lanes: Metal Detector Arches + X-Ray Baggage Scanners (ZERO NPCs!)
  for (const sx of [-12, 0, 12]) {
    // Metal detector walk-through arch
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

    // X-ray conveyor scanner tunnel beside arch
    const xrayBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.35, 2.2), darkMetalMat);
    xrayBox.position.set(sx + 2.4, 0.85, 3.2);
    terminalInteriorGroup.add(xrayBox);
    const conveyor = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 4.4), steelMat);
    conveyor.position.set(sx + 2.4, 0.72, 3.2);
    terminalInteriorGroup.add(conveyor);
  }

  // Interior ceiling warm light strips
  for (const lx of [-24, 0, 24]) {
    const strip = new THREE.Mesh(
      new THREE.BoxGeometry(16, 0.18, 0.9),
      new THREE.MeshBasicMaterial({ color: 0xfef9c3 })
    );
    strip.position.set(lx, 9.1, 0);
    terminalInteriorGroup.add(strip);
  }
  termGroup.add(terminalInteriorGroup);

  // ---- 3 ELEVATED JET BRIDGES / BOARDING TUNNELS CONNECTING TERMINAL TO AIRCRAFT GATES ----
  const gateXs = [-28, 0, 28];
  for (let gi = 0; gi < gateXs.length; gi++) {
    const gx = gateXs[gi];
    const tunnel = new THREE.Mesh(new THREE.BoxGeometry(3.4, 3.1, 17.5), steelMat);
    tunnel.position.set(gx, 4.2, -A.terminalDepth * 0.5 - 8.8);
    tunnel.castShadow = true;
    termGroup.add(tunnel);
    const tunnelWin = new THREE.Mesh(new THREE.BoxGeometry(3.46, 1.1, 14.5), terminalGlassMat);
    tunnelWin.position.set(gx, 4.4, -A.terminalDepth * 0.5 - 8.8);
    termGroup.add(tunnelWin);
    const supportLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 4.0, 10), darkMetalMat);
    supportLeg.position.set(gx, 2.0, -A.terminalDepth * 0.5 - 14.2);
    termGroup.add(supportLeg);
    const dockCollar = new THREE.Mesh(new THREE.BoxGeometry(3.8, 3.4, 1.4), darkMetalMat);
    dockCollar.position.set(gx, 4.2, -A.terminalDepth * 0.5 - 17.8);
    termGroup.add(dockCollar);
  }
  airportRoot.add(termGroup);

  // ---- LARGE OUTDOOR AIRPORT CAR PARKING LOT ----
  const parkLot = new THREE.Mesh(new THREE.BoxGeometry(62, 0.14, 34), asphaltMat);
  parkLot.position.set(A.parkingX, 0.08, A.parkingZ);
  airportRoot.add(parkLot);
  // White parking bay lines + parked vehicles (all 4-wheel with one-way black tinted windows!)
  const parkedColors = [0x0f766e, 0x1d4ed8, 0xd97706, 0x334155, 0xbe123c, 0x059669];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 6; col++) {
      const sx = A.parkingX - 24 + col * 9.2;
      const sz = A.parkingZ - 9 + row * 17.5;
      const line = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 5.2), whiteMat);
      line.position.set(sx - 4.4, 0.16, sz);
      airportRoot.add(line);
      if ((row + col) % 2 === 0 && !(row === 1 && col === 3)) {
        const parkedCar = buildSculptedCityVehicle('car', parkedColors[(row * 6 + col) % parkedColors.length]);
        parkedCar.root.position.set(sx, 0.15, sz);
        parkedCar.root.rotation.y = row === 0 ? 0 : Math.PI;
        airportRoot.add(parkedCar.root);
      }
    }
  }

  // ---- WIDE UNOBSTRUCTED RUNWAY, TAXIWAY, ATC TOWER, HANGAR & HELIPAD ----
  const runwayMesh = new THREE.Mesh(new THREE.BoxGeometry(A.runwayLength, 0.18, A.runwayWidth), asphaltMat);
  runwayMesh.position.set(A.centerX, 0.09, A.runwayZ);
  runwayMesh.receiveShadow = true;
  airportRoot.add(runwayMesh);
  for (let rx = -138; rx <= 138; rx += 14) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(7.5, 0.04, 0.9), whiteMat);
    dash.position.set(A.centerX + rx, 0.2, A.runwayZ);
    airportRoot.add(dash);
  }
  // Parallel Taxiway + 3 high-speed exit taxiway connectors
  const taxiwayMesh = new THREE.Mesh(new THREE.BoxGeometry(A.runwayLength - 36, 0.16, 12), asphaltMat);
  taxiwayMesh.position.set(A.centerX, 0.08, A.taxiwayZ);
  airportRoot.add(taxiwayMesh);
  for (const cx of [-115, 0, 115]) {
    const conn = new THREE.Mesh(new THREE.BoxGeometry(11, 0.16, Math.abs(A.runwayZ - A.taxiwayZ)), asphaltMat);
    conn.position.set(A.centerX + cx, 0.08, (A.runwayZ + A.taxiwayZ) * 0.5);
    airportRoot.add(conn);
  }

  // Modern ATC Control Tower
  const atcBase = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.6, 22, 12), whiteMat);
  atcBase.position.set(A.centerX + 94, 11, A.terminalZ - 14);
  airportRoot.add(atcBase);
  const atcCab = new THREE.Mesh(new THREE.CylinderGeometry(6.4, 4.2, 4.8, 12), terminalGlassMat);
  atcCab.position.set(A.centerX + 94, 24, A.terminalZ - 14);
  airportRoot.add(atcCab);
  const atcRoof = new THREE.Mesh(new THREE.CylinderGeometry(6.9, 6.9, 0.9, 12), emeraldMat);
  atcRoof.position.set(A.centerX + 94, 26.8, A.terminalZ - 14);
  airportRoot.add(atcRoof);

  // Helipad ("H") marking at Airport Rescue Helipad
  const heliPad = new THREE.Mesh(
    new THREE.CylinderGeometry(9.2, 9.6, 0.22, 24),
    darkMetalMat
  );
  heliPad.position.set(A.helipadX, 0.12, A.helipadZ);
  airportRoot.add(heliPad);
  const heliRing = new THREE.Mesh(
    new THREE.RingGeometry(7.2, 8.2, 32),
    new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide })
  );
  heliRing.rotation.x = -Math.PI / 2;
  heliRing.position.set(A.helipadX, 0.25, A.helipadZ);
  airportRoot.add(heliRing);

  // ---- AIRPORT GROUND SUPPORT VEHICLES ----
  const baggageCart = buildAirportGroundVehicle('baggage_cart');
  airportRoot.add(baggageCart);

  const shuttleBus = buildAirportGroundVehicle('shuttle_bus');
  airportRoot.add(shuttleBus);

  const airportFireTruck = buildAirportGroundVehicle('airport_fire');
  airportFireTruck.position.set(A.centerX + 74, 0.14, A.taxiwayZ + 12);
  airportFireTruck.rotation.y = Math.PI * 0.5;
  airportRoot.add(airportFireTruck);

  const pushbackTug = buildAirportGroundVehicle('tow_tug');
  airportRoot.add(pushbackTug);

  // ---- 4 SIMULTANEOUS DYNAMIC AI AIRPLANES (LAND -> TAXI -> GATE BOARDING -> PUSHBACK -> TAKEOFF) ----
  const airlinerDefs = [
    { livery: 0x0284c7, tail: 0x047857, gateX: A.terminalX - 28, phaseOffset: 0.0 },
    { livery: 0x059669, tail: 0xf59e0b, gateX: A.terminalX, phaseOffset: 0.26 },
    { livery: 0x1d4ed8, tail: 0xef4444, gateX: A.terminalX + 28, phaseOffset: 0.52 },
    { livery: 0x0f766e, tail: 0x38bdf8, gateX: A.terminalX - 28, phaseOffset: 0.77 },
  ];
  const dynamicPlanes = airlinerDefs.map((def) => {
    const mesh = buildCommercialAirliner(def.livery, def.tail);
    mesh.scale.setScalar(0.86);
    mesh.traverse((o) => {
      o.frustumCulled = false;
    });
    airportRoot.add(mesh);
    return { ...def, mesh };
  });

  // ---- CONTINUOUS AIRPORT PERIMETER SECURITY WALL (CONNECTS SEAMLESSLY TO BOTH ENDS OF MAIN TERMINAL!) ----
  const SW = AIRPORT_SECURITY_WALL_SPEC;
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

    // Lower solid reinforced concrete security wall (2.4m tall)
    const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.4, len), secWallBaseMat);
    lowerWall.position.set(0, 1.2, 0);
    lowerWall.castShadow = true;
    lowerWall.receiveShadow = true;
    spanGroup.add(lowerWall);

    // Upper steel security mesh fence + yellow caution stripe (total 4.3m tall)
    const upperFence = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.75, len), secFenceMat);
    upperFence.position.set(0, 3.28, 0);
    spanGroup.add(upperFence);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.2, len), yellowMat);
    topRail.position.set(0, 4.22, 0);
    spanGroup.add(topRail);

    // Periodic security concrete pillars every ~16m
    const pillarCount = Math.max(2, Math.floor(len / 16));
    for (let pi = 0; pi <= pillarCount; pi++) {
      const pz = -len * 0.5 + (pi / pillarCount) * len;
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.95, 4.45, 0.95), concreteMat);
      pil.position.set(0, 2.22, pz);
      spanGroup.add(pil);
    }
    airportRoot.add(spanGroup);
  };

  // South-West wall: from West perimeter corner right into the Left wall of Main Terminal
  addAirportWallSpan(SW.minX, SW.southWallZ, SW.terminalLeftX + 0.4, SW.southWallZ);
  // South-East wall: from Right wall of Main Terminal right to East perimeter corner (leaving helipad access cleanly south)
  addAirportWallSpan(SW.terminalRightX - 0.4, SW.southWallZ, SW.maxX, SW.southWallZ);
  // West, North, and East perimeter walls sealing the entire runway, taxiways & apron
  addAirportWallSpan(SW.minX, SW.southWallZ, SW.minX, SW.minZ);
  addAirportWallSpan(SW.minX, SW.minZ, SW.maxX, SW.minZ);
  addAirportWallSpan(SW.maxX, SW.minZ, SW.maxX, SW.southWallZ);

  const airsideWarnTex = makeSignTexture('RESTRICTED AIRSIDE', 'BOARD VIA TERMINAL JET BRIDGES ONLY', '#991b1b', '#facc15');
  texturesToDispose.push(airsideWarnTex);
  for (const wx of [SW.terminalLeftX - 14, SW.terminalRightX + 14]) {
    const wSign = new THREE.Mesh(
      new THREE.BoxGeometry(6.2, 1.4, 0.16),
      new THREE.MeshStandardMaterial({ map: airsideWarnTex, roughness: 0.4 })
    );
    wSign.position.set(wx, 2.7, SW.southWallZ + 0.5);
    airportRoot.add(wSign);
  }

  root.add(airportRoot);

  /* ==========================================================================
   * 2. TWIN-TRACK PARALLEL RAILWAY, ENCLOSED HOLLOW ARCH TUNNEL, STATIONS & YARD
   * ======================================================================== */
  const railRoot = new THREE.Group();
  const ballastMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.94 });
  const sleeperMat = new THREE.MeshStandardMaterial({ color: 0x573b22, roughness: 0.9 });
  const railSteelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.88 });
  const tunnelStoneMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 });
  const tunnelDarkVaultMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.96,
    side: THREE.DoubleSide,
  });
  const mountainGreenMat = new THREE.MeshStandardMaterial({ color: 0x22543d, roughness: 0.94 });

  // Unified wide gravel ballast bed + TWO parallel twin tracks (Up-line: -2.25m & Down-line: +2.25m)
  const trackSamples = 240;
  const halfTrack = RAILWAY_WORLD_SPEC.trackHalfSpacingM; // 2.25m
  const ballastPts: THREE.Vector3[] = [];
  const railCurvesPts: THREE.Vector3[][] = [[], [], [], []];
  const sleeperGeo = new THREE.BoxGeometry(3.2, 0.14, 0.34);
  const sleeperInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, trackSamples * 2);
  const dummy = new THREE.Object3D();

  for (let i = 0; i < trackSamples; i++) {
    const ang = (i / trackSamples) * Math.PI * 2;
    const p = getRailPoint(ang);
    const nx = -p.tz;
    const nz = p.tx;
    ballastPts.push(new THREE.Vector3(p.x, 0.08, p.z));

    // Up-line track (-halfTrack): left & right steel rails
    railCurvesPts[0].push(new THREE.Vector3(p.x + nx * (-halfTrack - 0.82), 0.28, p.z + nz * (-halfTrack - 0.82)));
    railCurvesPts[1].push(new THREE.Vector3(p.x + nx * (-halfTrack + 0.82), 0.28, p.z + nz * (-halfTrack + 0.82)));
    // Down-line track (+halfTrack): left & right steel rails
    railCurvesPts[2].push(new THREE.Vector3(p.x + nx * (halfTrack - 0.82), 0.28, p.z + nz * (halfTrack - 0.82)));
    railCurvesPts[3].push(new THREE.Vector3(p.x + nx * (halfTrack + 0.82), 0.28, p.z + nz * (halfTrack + 0.82)));

    // Timber sleepers under BOTH parallel tracks
    dummy.position.set(p.x - nx * halfTrack, 0.16, p.z - nz * halfTrack);
    dummy.rotation.set(0, p.heading, 0);
    dummy.updateMatrix();
    sleeperInst.setMatrixAt(i * 2, dummy.matrix);

    dummy.position.set(p.x + nx * halfTrack, 0.16, p.z + nz * halfTrack);
    dummy.rotation.set(0, p.heading, 0);
    dummy.updateMatrix();
    sleeperInst.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  sleeperInst.instanceMatrix.needsUpdate = true;
  railRoot.add(sleeperInst);

  const ballastCurve = new THREE.CatmullRomCurve3(ballastPts, true);
  const ballastMesh = new THREE.Mesh(new THREE.TubeGeometry(ballastCurve, 200, 4.75, 6, true), ballastMat);
  ballastMesh.scale.set(1, 0.09, 1);
  railRoot.add(ballastMesh);

  for (const pts of railCurvesPts) {
    const rCurve = new THREE.CatmullRomCurve3(pts, true);
    railRoot.add(new THREE.Mesh(new THREE.TubeGeometry(rCurve, 200, 0.1, 6, true), railSteelMat));
  }

  // ---- COMPLETE SYMMETRICAL ENCLOSED HOLLOW ARCH TUNNEL (BOTH ENTRY & EXIT PORTALS + ARCH VAULT + ORGANIC HILL) ----
  // Extruded horseshoe-arch concrete portal shape (hollow opening: 11.4m wide × 7.6m high to clear BOTH twin tracks!)
  const portalShape = new THREE.Shape();
  portalShape.moveTo(-9.2, 0);
  portalShape.lineTo(9.2, 0);
  portalShape.lineTo(9.2, 9.8);
  portalShape.quadraticCurveTo(0, 12.2, -9.2, 9.8);
  portalShape.closePath();

  const archHole = new THREE.Path();
  archHole.moveTo(-5.7, 0);
  archHole.lineTo(-5.7, 3.8);
  archHole.absarc(0, 3.8, 5.7, Math.PI, 0, true);
  archHole.lineTo(5.7, 0);
  archHole.closePath();
  portalShape.holes.push(archHole);

  const portalExtrudeGeo = new THREE.ExtrudeGeometry(portalShape, {
    depth: 2.2,
    bevelEnabled: true,
    bevelThickness: 0.25,
    bevelSize: 0.22,
    bevelSegments: 2,
    curveSegments: 20,
  });
  portalExtrudeGeo.translate(0, 0, -1.1);

  for (const tun of RAILWAY_WORLD_SPEC.tunnels) {
    const pMid = getRailPoint(tun.angleRad);
    const tunnelGroup = new THREE.Group();
    tunnelGroup.position.set(pMid.x, 0, pMid.z);
    tunnelGroup.rotation.y = pMid.heading;

    const tunnelLen = 48;

    // 1. Symmetrical Horseshoe-Arch Concrete/Stone Portals at BOTH Entry (-24m) and Exit (+24m)!
    for (const pz of [-tunnelLen * 0.5, tunnelLen * 0.5]) {
      const portal = new THREE.Mesh(portalExtrudeGeo, tunnelStoneMat);
      portal.position.set(0, 0, pz);
      portal.castShadow = true;
      portal.receiveShadow = true;
      tunnelGroup.add(portal);

      // Decorative keystone parapet cap & yellow clearance marker on BOTH ends
      const cap = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.85, 2.7), concreteMat);
      cap.position.set(0, 10.6, pz);
      tunnelGroup.add(cap);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.35, 2.55), yellowMat);
      stripe.position.set(0, 9.8, pz);
      tunnelGroup.add(stripe);
    }

    // 2. Complete Hollow Arched Interior Vault Ceiling & Side Walls enclosing the full 48m bore!
    const vaultRoof = new THREE.Mesh(
      new THREE.CylinderGeometry(5.75, 5.75, tunnelLen, 24, 1, true, 0, Math.PI),
      tunnelDarkVaultMat
    );
    vaultRoof.rotation.z = Math.PI / 2;
    vaultRoof.rotation.x = Math.PI / 2;
    vaultRoof.position.set(0, 3.8, 0);
    tunnelGroup.add(vaultRoof);

    for (const sx of [-1, 1] as const) {
      const innerSideWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 4.0, tunnelLen),
        tunnelDarkVaultMat
      );
      innerSideWall.position.set(sx * 6.1, 2.0, 0);
      tunnelGroup.add(innerSideWall);
    }

    // 3. Smooth Multi-Segmented Organic Earth Hill draped over the tunnel (ZERO sharp cones!)
    const hillDomeGeo = new THREE.SphereGeometry(26, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const mainRidge = new THREE.Mesh(hillDomeGeo, mountainGreenMat);
    mainRidge.scale.set(1.25, 0.72, 0.92);
    mainRidge.position.set(0, 10.2, 0);
    mainRidge.receiveShadow = true;
    tunnelGroup.add(mainRidge);

    // Gentle side earth embankments sloping smoothly down to ground level outside BOTH flanks
    for (const sx of [-1, 1] as const) {
      const flankMound = new THREE.Mesh(hillDomeGeo, mountainGreenMat);
      flankMound.scale.set(0.85, 0.68, 0.98);
      flankMound.position.set(sx * 18.5, -0.4, 0);
      flankMound.receiveShadow = true;
      tunnelGroup.add(flankMound);
    }

    railRoot.add(tunnelGroup);
  }

  // ---- 2 DISTINCT PASSENGER RAILWAY STATIONS (STATION A & STATION B — ROAD-CONNECTED + CANOPY + PARKING!) ----
  for (const st of RAILWAY_WORLD_SPEC.stations) {
    const p = getRailPoint(st.trackAngleRad);
    const stGroup = new THREE.Group();
    stGroup.position.set(st.platformX, 0, st.platformZ);
    stGroup.rotation.y = p.heading;

    // Raised concrete boarding platform cleanly aligned beside the inner Up-line passenger track
    const plat = new THREE.Mesh(new THREE.BoxGeometry(7.6, 1.1, 46), concreteMat);
    plat.position.set(0, 0.55, 0);
    plat.receiveShadow = true;
    stGroup.add(plat);
    // Yellow safety edge stripe
    const edge = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.14, 46), yellowMat);
    edge.position.set(3.6, 0.56, 0);
    stGroup.add(edge);
    // Steel canopy shelter & support columns
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.4, 0.38, 36), emeraldMat);
    canopy.position.set(-0.3, 5.1, 0);
    stGroup.add(canopy);
    for (let cz = -15; cz <= 15; cz += 7.5) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 4.4, 8), steelMat);
      col.position.set(-0.8, 2.8, cz);
      stGroup.add(col);
    }
    // Station Ticket Building & Waiting Shelter (strictly aniconic)
    const ticketHall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.4, 14), whiteMat);
    ticketHall.position.set(-6.0, 2.2, 0);
    stGroup.add(ticketHall);
    const ticketRoof = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.45, 15.2), emeraldMat);
    ticketRoof.position.set(-6.0, 4.55, 0);
    stGroup.add(ticketRoof);

    // Station Car Parking Apron + Paved Access Driveway connecting smoothly toward the city road loop
    const stParking = new THREE.Mesh(new THREE.BoxGeometry(16, 0.14, 24), asphaltMat);
    stParking.position.set(-16.5, 0.07, 0);
    stParking.receiveShadow = true;
    stGroup.add(stParking);
    for (let pz = -8; pz <= 8; pz += 4) {
      const pLine = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.04, 0.18), whiteMat);
      pLine.position.set(-16.5, 0.15, pz);
      stGroup.add(pLine);
    }
    // Connecting paved road spur reaching toward inner city road network
    const accessSpur = new THREE.Mesh(new THREE.BoxGeometry(36, 0.13, 8.6), asphaltMat);
    accessSpur.position.set(-38, 0.065, 0);
    accessSpur.receiveShadow = true;
    stGroup.add(accessSpur);

    const signTex = makeSignTexture(
      st.id === 'station_north' ? 'STATION A · NORTH' : 'STATION B · COASTAL',
      st.shortMl,
      '#064e3b',
      '#fbbf24'
    );
    texturesToDispose.push(signTex);
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 1.5, 11.5),
      new THREE.MeshStandardMaterial({ map: signTex, emissiveMap: signTex, emissive: 0xffffff, emissiveIntensity: 0.45 })
    );
    board.position.set(3.0, 5.5, 0);
    stGroup.add(board);

    railRoot.add(stGroup);
  }

  // ---- DEDICATED CARGO & FUEL LOGISTICS YARD + OIL TANKER STORAGE ----
  const yardGroup = new THREE.Group();
  yardGroup.position.set(RAILWAY_WORLD_SPEC.cargoYardX, 0, RAILWAY_WORLD_SPEC.cargoYardZ);
  const yardPad = new THREE.Mesh(new THREE.BoxGeometry(56, 0.2, 38), concreteMat);
  yardPad.position.set(0, 0.1, 0);
  yardGroup.add(yardPad);

  // 3 Giant Bulk Petrol/Diesel Storage Tanks
  for (let ti = 0; ti < 3; ti++) {
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 9.2, 20), whiteMat);
    tank.position.set(-16 + ti * 13, 4.7, -10);
    tank.castShadow = true;
    yardGroup.add(tank);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(4.68, 4.68, 1.4, 20), yellowMat);
    band.position.set(-16 + ti * 13, 5.8, -10);
    yardGroup.add(band);
  }
  // Fuel Loading Gantry Crane
  const gantrySpan = new THREE.Mesh(new THREE.BoxGeometry(24, 1.1, 2.4), yellowMat);
  gantrySpan.position.set(4, 8.8, 6);
  yardGroup.add(gantrySpan);
  for (const gx of [-7, 15]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.9, 8.8, 1.2), darkMetalMat);
    leg.position.set(gx, 4.4, 6);
    yardGroup.add(leg);
  }
  const yardSignTex = makeSignTexture('CARGO & FUEL YARD', 'OIL TANKER LOGISTICS · PETROL SUPPLY', '#7c2d12', '#facc15');
  texturesToDispose.push(yardSignTex);
  const yardSign = new THREE.Mesh(
    new THREE.BoxGeometry(16, 2.4, 0.3),
    new THREE.MeshStandardMaterial({ map: yardSignTex, roughness: 0.35 })
  );
  yardSign.position.set(4, 10.6, 6);
  yardGroup.add(yardSign);

  // Parked Fuel Tanker Supply Truck in the Cargo Yard (ready to transport fuel to petrol pump!)
  const supplyTruck = new THREE.Group();
  supplyTruck.position.set(-18, 0.2, 11);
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

  // ---- LIVE ARTICULATED PASSENGER TRAIN (LOCOMOTIVE + 3 COACHES) ----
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

  // ---- SEPARATE GOODS & OIL TANKER TRAIN (FREIGHT LOCO + 4 OIL TANKERS + 2 CARGO FLATBEDS) ----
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

  root.add(railRoot);
  scene.add(root);

  // Runtime animation state
  let smoothBoomLift = 0;
  let smoothDoorOpen = 0;
  let trainAngle = RAILWAY_WORLD_SPEC.stations[0].trackAngleRad;
  let trainDwellTimer = 6.0;
  let lastDockedStationId: string | null = RAILWAY_WORLD_SPEC.stations[0].id;
  let goodsAngle = Math.PI * 0.78;

  let manualPassOmega = 0;
  let manualGoodsOmega = 0.042;
  let lastHornStationKey = '';

  const update: AirportAndRailwayBundle['update'] = ({
    visualElapsed,
    rawDt,
    playerX,
    playerZ,
    onFootMode,
    trainSnapshotOut,
    trainDriverControl,
  }) => {
    // 1. Airport Security Gate Boom Barriers (lift smoothly when player approaches!)
    const distToGate = Math.hypot(playerX - A.securityGateX, playerZ - A.securityGateZ);
    const wantBoomOpen = distToGate < 20;
    smoothBoomLift = THREE.MathUtils.damp(smoothBoomLift, wantBoomOpen ? 1.25 : 0, 5.5, rawDt);
    securityBoomLeft.rotation.z = smoothBoomLift;
    securityBoomRight.rotation.z = -smoothBoomLift;

    // 2. Airport Terminal Sliding Doors + Interior Reveal (ONLY visible when player enters terminal!)
    const relTermX = playerX - A.terminalX;
    const relTermZ = playerZ - A.terminalZ;
    const nearTerminalDoor = Math.abs(relTermX) < 12 && relTermZ > A.terminalDepth * 0.5 - 6 && relTermZ < A.terminalDepth * 0.5 + 10;
    const insideTerminal =
      onFootMode &&
      Math.abs(relTermX) < A.terminalWidth * 0.49 &&
      Math.abs(relTermZ) < A.terminalDepth * 0.49;
    smoothDoorOpen = THREE.MathUtils.damp(smoothDoorOpen, nearTerminalDoor || insideTerminal ? 3.2 : 0, 6.5, rawDt);
    terminalDoorLeft.position.x = -2.2 - smoothDoorOpen;
    terminalDoorRight.position.x = 2.2 + smoothDoorOpen;
    terminalInteriorGroup.visible = insideTerminal;
    terminalExteriorVeil.visible = !insideTerminal;

    // 3. Airport Ground Support Vehicles (Baggage Cart + Passenger Shuttle Bus looping smoothly!)
    const bagT = (visualElapsed * 0.09) % 1;
    const bagAng = bagT * Math.PI * 2;
    const bagX = A.terminalX + Math.cos(bagAng) * 52;
    const bagZ = A.terminalZ - 26 + Math.sin(bagAng) * 14;
    baggageCart.position.set(bagX, 0.14, bagZ);
    baggageCart.rotation.y = Math.atan2(-Math.sin(bagAng) * 52, Math.cos(bagAng) * 14);

    const busT = (visualElapsed * 0.065) % 1;
    const busAng = busT * Math.PI * 2;
    const busX = A.terminalX - 18 + Math.cos(busAng) * 46;
    const busZ = A.terminalZ + 20 + Math.sin(busAng) * 5;
    shuttleBus.position.set(busX, 0.14, busZ);
    shuttleBus.rotation.y = Math.atan2(-Math.sin(busAng) * 46, Math.cos(busAng) * 5);

    // 4. 4 SIMULTANEOUS DYNAMIC AI AIRPLANES (Full Operational Cycle: Approach -> Land -> Taxi -> Gate Boarding -> Pushback -> Takeoff!)
    const cycleDuration = 84;
    let tugPlaced = false;
    for (let pi = 0; pi < dynamicPlanes.length; pi++) {
      const pDef = dynamicPlanes[pi];
      const u = ((visualElapsed / cycleDuration) + pDef.phaseOffset) % 1;
      const gx = pDef.gateX;
      const gateZ = A.terminalZ - A.terminalDepth * 0.5 - 22;
      const taxiZ = A.taxiwayZ;
      const rwZ = A.runwayZ;
      let px = gx;
      let py = 0.2;
      let pz = gateZ;
      let yaw = 0;
      let pitch = 0;
      let roll = 0;

      if (u < 0.22) {
        // Phase 1: Final Approach & Smooth Touchdown on Runway (West -> East)
        const s = u / 0.22;
        px = THREE.MathUtils.lerp(A.centerX - 310, A.centerX - 115, s);
        py = THREE.MathUtils.lerp(48, 0.2, Math.min(1, s * 1.15));
        pz = rwZ;
        yaw = Math.PI * 0.5;
        pitch = s < 0.85 ? 0.08 : 0;
      } else if (u < 0.36) {
        // Phase 2: Runway Rollout Deceleration -> Turn South onto Taxiway -> Taxi to Gate
        const s = (u - 0.22) / 0.14;
        if (s < 0.5) {
          const k = s / 0.5;
          px = THREE.MathUtils.lerp(A.centerX - 115, A.centerX + 115, k);
          pz = rwZ;
          yaw = Math.PI * 0.5;
        } else {
          const k = (s - 0.5) / 0.5;
          px = THREE.MathUtils.lerp(A.centerX + 115, gx, k);
          pz = THREE.MathUtils.lerp(rwZ, taxiZ, Math.min(1, k * 2.2));
          yaw = -Math.PI * 0.5;
        }
      } else if (u < 0.42) {
        // Phase 3: Pull smoothly nose-in to Terminal Jet Bridge Gate
        const s = (u - 0.36) / 0.06;
        px = gx;
        pz = THREE.MathUtils.lerp(taxiZ, gateZ, s);
        yaw = 0; // Nose facing +Z toward terminal jet bridge
      } else if (u < 0.64) {
        // Phase 4: Parked at Terminal Jet Bridge (Simulating Boarding / Deboarding!)
        px = gx;
        pz = gateZ;
        yaw = 0;
      } else if (u < 0.72) {
        // Phase 5: Pushback via Tow Tug from Gate onto Taxiway!
        const s = (u - 0.64) / 0.08;
        px = gx;
        pz = THREE.MathUtils.lerp(gateZ, taxiZ, s);
        yaw = THREE.MathUtils.lerp(0, Math.PI * 0.5, Math.max(0, (s - 0.65) / 0.35));
        if (!tugPlaced) {
          pushbackTug.position.set(px, 0.14, pz + 11.2);
          pushbackTug.rotation.y = Math.PI;
          tugPlaced = true;
        }
      } else if (u < 0.82) {
        // Phase 6: Taxi West to Runway Threshold & Align for Departure
        const s = (u - 0.72) / 0.1;
        px = THREE.MathUtils.lerp(gx, A.centerX - 122, s);
        pz = THREE.MathUtils.lerp(taxiZ, rwZ, Math.max(0, (s - 0.6) / 0.4));
        yaw = s < 0.75 ? -Math.PI * 0.5 : Math.PI * 0.5;
      } else {
        // Phase 7: Full-Power Runway Takeoff Acceleration & Scenic Climb Out!
        const s = (u - 0.82) / 0.18;
        const accel = s * s;
        px = THREE.MathUtils.lerp(A.centerX - 122, A.centerX + 340, s);
        py = s < 0.38 ? 0.2 : Math.pow((s - 0.38) / 0.62, 1.35) * 68;
        pz = rwZ - Math.max(0, s - 0.65) * 85;
        yaw = Math.PI * 0.5 - Math.max(0, s - 0.65) * 0.45;
        pitch = s < 0.36 ? 0 : -0.18 * Math.min(1, (s - 0.36) * 4);
        roll = s > 0.65 ? 0.16 * accel : 0;
      }

      pDef.mesh.rotation.order = 'YXZ';
      pDef.mesh.position.set(px, py, pz);
      pDef.mesh.rotation.set(pitch, yaw, roll);
    }
    if (!tugPlaced) {
      pushbackTug.position.set(A.terminalX + 6, 0.14, A.terminalZ - A.terminalDepth * 0.5 - 14);
      pushbackTug.rotation.y = Math.PI * 0.5;
    }

    // 5. LIVE PASSENGER TRAIN (AUTO TIMETABLE OR MANUAL DRIVER MODE!)
    let dockedStation: RailwayStationSpec | null = null;
    let trainSpeedRad = 0;
    let approachingHorn = false;
    const drivingPass = Boolean(trainDriverControl?.enabled && trainDriverControl.trainType === 'passenger');
    const drivingGoods = Boolean(trainDriverControl?.enabled && trainDriverControl.trainType === 'goods');

    if (drivingPass && trainDriverControl) {
      const targetOmega = trainDriverControl.braking ? 0 : trainDriverControl.throttle * 0.125;
      manualPassOmega = THREE.MathUtils.damp(manualPassOmega, targetOmega, trainDriverControl.braking ? 4.5 : 1.8, rawDt);
      trainSpeedRad = manualPassOmega;
      trainAngle = (trainAngle + trainSpeedRad * rawDt) % (Math.PI * 2);
      // Detect station docking if stopped near Station A or B
      if (trainSpeedRad < 0.012) {
        for (const st of RAILWAY_WORLD_SPEC.stations) {
          const stNorm = ((st.trackAngleRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const curNorm = ((trainAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const distAng = Math.abs(Math.atan2(Math.sin(curNorm - stNorm), Math.cos(curNorm - stNorm)));
          if (distAng < 0.14) {
            dockedStation = st;
            break;
          }
        }
      }
    } else if (trainDwellTimer > 0) {
      trainDwellTimer = Math.max(0, trainDwellTimer - rawDt);
      dockedStation =
        RAILWAY_WORLD_SPEC.stations.find((s) => s.id === lastDockedStationId) ?? null;
    } else {
      const baseOmega = 0.088;
      trainSpeedRad = baseOmega;
      const nextAngle = (trainAngle + trainSpeedRad * rawDt) % (Math.PI * 2);

      for (const st of RAILWAY_WORLD_SPEC.stations) {
        const targetAng = ((st.trackAngleRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const curNorm = ((trainAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        let diff = targetAng - curNorm;
        if (diff < -Math.PI) diff += Math.PI * 2;
        if (diff > Math.PI) diff -= Math.PI * 2;
        // Automatic Station-Approach Train Horn/Bell trigger!
        if (diff > 0.06 && diff < 0.24 && lastHornStationKey !== `${st.id}_${Math.floor(visualElapsed / 25)}`) {
          lastHornStationKey = `${st.id}_${Math.floor(visualElapsed / 25)}`;
          approachingHorn = true;
        }
        if (diff > 0 && diff <= trainSpeedRad * rawDt + 0.008 && st.id !== lastDockedStationId) {
          trainAngle = targetAng;
          trainDwellTimer = 12.0;
          lastDockedStationId = st.id;
          dockedStation = st;
          trainSpeedRad = 0;
          break;
        }
      }
      if (trainSpeedRad > 0) {
        trainAngle = nextAngle;
        const curNorm = ((trainAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const lastSt = RAILWAY_WORLD_SPEC.stations.find((s) => s.id === lastDockedStationId);
        if (lastSt) {
          const stNorm = ((lastSt.trackAngleRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const distAng = Math.abs(Math.atan2(Math.sin(curNorm - stNorm), Math.cos(curNorm - stNorm)));
          if (distAng > 0.25) lastDockedStationId = null;
        }
      }
    }

    for (let ci = 0; ci < passengerTrainCars.length; ci++) {
      const carAng = trainAngle - ci * 0.062;
      const cp = getRailOffsetPoint(carAng, -RAILWAY_WORLD_SPEC.trackHalfSpacingM);
      passengerTrainCars[ci].position.set(cp.x, 0.14, cp.z);
      passengerTrainCars[ci].rotation.y = cp.heading;
    }

    // 6. SEPARATE GOODS & OIL TANKER TRAIN ON PARALLEL DOWN-LINE TRACK (+2.25m)!
    if (drivingGoods && trainDriverControl) {
      const targetG = trainDriverControl.braking ? 0 : trainDriverControl.throttle * 0.095;
      manualGoodsOmega = THREE.MathUtils.damp(manualGoodsOmega, targetG, trainDriverControl.braking ? 4.2 : 1.5, rawDt);
    } else {
      manualGoodsOmega = 0.042;
    }
    goodsAngle = (goodsAngle - manualGoodsOmega * rawDt + Math.PI * 2) % (Math.PI * 2);
    for (let gi = 0; gi < goodsTrainCars.length; gi++) {
      const carAng = goodsAngle + gi * 0.052;
      const gp = getRailOffsetPoint(carAng, +RAILWAY_WORLD_SPEC.trackHalfSpacingM);
      goodsTrainCars[gi].position.set(gp.x, 0.14, gp.z);
      goodsTrainCars[gi].rotation.y = gp.heading + Math.PI;
    }

    if (trainSnapshotOut) {
      const lead = drivingGoods ? getRailPoint(goodsAngle, 1.032) : getRailPoint(trainAngle);
      const nextStation =
        dockedStation?.id === 'station_north'
          ? RAILWAY_WORLD_SPEC.stations[1]
          : RAILWAY_WORLD_SPEC.stations[0];

      const curNorm = ((trainAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const etaTo = (st: RailwayStationSpec) => {
        if (dockedStation?.id === st.id) return 0;
        const stNorm = ((st.trackAngleRad % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        let d = stNorm - curNorm;
        if (d < 0) d += Math.PI * 2;
        return Math.max(1, Math.round(d / 0.088));
      };

      trainSnapshotOut.x = lead.x;
      trainSnapshotOut.y = 0.2;
      trainSnapshotOut.z = lead.z;
      trainSnapshotOut.headingRad = drivingGoods ? lead.heading + Math.PI : lead.heading;
      trainSnapshotOut.dockedStation = dockedStation;
      trainSnapshotOut.nextStation = nextStation;
      trainSnapshotOut.speedMps = (drivingGoods ? manualGoodsOmega : trainSpeedRad) * 260;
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
