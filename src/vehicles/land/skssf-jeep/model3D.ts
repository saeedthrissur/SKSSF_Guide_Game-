/**
 * SKSSF Announcement Jeep 3D Model Builder (PA Horns, Official Flag, Swappable Driver Side)
 */
import * as THREE from 'three';
import { buildDetailedAlloyWheel } from '../../shared/materials';
import {
  createContactShadowTexture,
  createDynamicNumberPlateTexture,
  createHeadlightBeamTexture,
  createHeadlightRoadPoolTexture,
  createModernDigitalDashTexture,
  createOfficialSkssfFlagTexture,
  createSideBannerTexture,
  createSpareWheelCoverTexture,
} from '../../../world/infrastructure/textures';
export { buildRegularCarSuvModel, buildRegularSedanModel } from './regularSuvModel3D';

export interface ModernJeepHandles {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  wheels: THREE.Group[];
  frontWheelPivots: THREE.Group[];
  steeringWheel: THREE.Group;
  steerCol: THREE.Mesh;
  dashScreen: THREE.Mesh;
  flagRigGroup: THREE.Group;
  flagModule: THREE.Group;
  flagGeo: THREE.PlaneGeometry;
  flagRestPos: Float32Array;
  flagGeoBack: THREE.PlaneGeometry;
  flagRestPosBack: Float32Array;
  speakerRigGroup: THREE.Group;
  speakerModule: THREE.Group;
  stickerRigGroup: THREE.Group;
  ampRigGroup: THREE.Group;
  soundWaveRings: THREE.Mesh[];
  headlightLedMat: THREE.MeshStandardMaterial;
  headlightBeamsGroup: THREE.Group;
  headlightPointLight: THREE.PointLight;
  dashScreenMat: THREE.MeshStandardMaterial;
  brakeLightMats: THREE.MeshStandardMaterial[];
  reverseLightMats: THREE.MeshStandardMaterial[];
  leftTurnMat: THREE.MeshBasicMaterial;
  rightTurnMat: THREE.MeshBasicMaterial;
  ambientStripMat: THREE.MeshStandardMaterial;
  ampLedMat: THREE.MeshStandardMaterial;
  wiperLeft: THREE.Group;
  wiperRight: THREE.Group;
  setNumberPlateLabel: (label: string) => void;
}

export function buildModernSkssfJeep(
  maxAnisotropy: number,
  texturesToDispose: THREE.Texture[]
): ModernJeepHandles {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const flagTex = createOfficialSkssfFlagTexture(maxAnisotropy, false);
  const flagTexBack = createOfficialSkssfFlagTexture(maxAnisotropy, true);
  const bannerTex = createSideBannerTexture(maxAnisotropy);
  const spareTex = createSpareWheelCoverTexture(maxAnisotropy);
  const dashTex = createModernDigitalDashTexture(maxAnisotropy);
  const beamTex = createHeadlightBeamTexture();
  const roadPoolTex = createHeadlightRoadPoolTexture();
  const contactShadowTex = createContactShadowTexture();
  texturesToDispose.push(
    flagTex,
    flagTexBack,
    bannerTex,
    spareTex,
    dashTex,
    beamTex,
    roadPoolTex,
    contactShadowTex
  );

  const pearlWhiteMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.18,
    metalness: 0.12,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const metallicEmeraldMat = new THREE.MeshPhysicalMaterial({
    color: 0x047857,
    roughness: 0.22,
    metalness: 0.28,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });
  const glossBlackTrimMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.34,
    metalness: 0.42,
  });
  const matteFenderMat = new THREE.MeshStandardMaterial({
    color: 0x161f2e,
    roughness: 0.72,
    metalness: 0.16,
  });
  const gunmetalAlloyMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.2,
    metalness: 0.9,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.12,
    metalness: 0.95,
  });
  const goldAccentMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    roughness: 0.22,
    metalness: 0.84,
  });
  const charcoalCockpitMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.76,
    metalness: 0.1,
  });
  const seatLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.68,
    metalness: 0.08,
  });
  const rubberTireMat = new THREE.MeshStandardMaterial({
    color: 0x0d121d,
    roughness: 0.92,
    metalness: 0.04,
  });
  // ONE-WAY BLACK TINTED AUTOMOTIVE GLASS:
  // Exterior face = 100% opaque glossy jet-black (nobody can see inside from outside)
  // Interior face = crystal-clear faint white tint (clear unobstructed view looking out from Cockpit POV!)
  const oneWayOuterBlackGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x04060a,
    roughness: 0.08,
    metalness: 0.48,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    side: THREE.FrontSide,
  });
  const oneWayInnerClearGlassMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const ledWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xe0f2fe,
    emissiveIntensity: 2.2,
    roughness: 0.1,
  });
  const leftTurnMat = new THREE.MeshBasicMaterial({ color: 0x78350f });
  const rightTurnMat = new THREE.MeshBasicMaterial({ color: 0x78350f });
  const towHookRedMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    roughness: 0.35,
    metalness: 0.4,
  });

  const brakeLightMatL = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.7,
    roughness: 0.18,
  });
  const brakeLightMatR = brakeLightMatL.clone();
  const reverseLightMatL = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xffffff,
    emissiveIntensity: 0.08,
  });
  const reverseLightMatR = reverseLightMatL.clone();

  // Soft radial contact shadow directly beneath the Jeep (prevents floating look!)
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.15, 5.45),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
    })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.set(0, 0.024, 0.02);
  root.add(contactShadow);

  // ---- 1. INNER STRUCTURAL CHASSIS TUB (NARROWER THAN WHEEL INNER EDGE SO ZERO TIRE CLIPPING!) ----
  const underChassis = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.2, 4.02), glossBlackTrimMat);
  underChassis.position.set(0, 0.48, -0.04);
  underChassis.castShadow = true;
  bodyGroup.add(underChassis);

  // Solid cabin floor pan + engine bay core + rear cargo tub (no see-through gaps!)
  const engineBlockInner = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.44, 1.38), glossBlackTrimMat);
  engineBlockInner.position.set(0, 0.76, -1.32);
  bodyGroup.add(engineBlockInner);

  const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.12, 2.52), charcoalCockpitMat);
  cabinFloor.position.set(0, 0.59, 0.68);
  bodyGroup.add(cabinFloor);

  // Center transmission tunnel & gear knob
  const centerTunnel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 1.48), charcoalCockpitMat);
  centerTunnel.position.set(0, 0.74, 0.18);
  bodyGroup.add(centerTunnel);
  const gearStick = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, 0.24, 8), chromeMat);
  gearStick.position.set(0, 0.94, -0.02);
  bodyGroup.add(gearStick);
  const gearKnob = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), glossBlackTrimMat);
  gearKnob.position.set(0, 1.07, -0.02);
  bodyGroup.add(gearKnob);

  // Two Sculpted Front Bucket Seats (strictly aniconic — NO human figures!)
  for (const sx of [-0.42, 0.42]) {
    const seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.15, 0.56), seatLeatherMat);
    seatBase.position.set(sx, 0.74, 0.14);
    bodyGroup.add(seatBase);
    const seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.14), seatLeatherMat);
    seatBack.position.set(sx, 1.09, 0.37);
    seatBack.rotation.x = 0.14;
    bodyGroup.add(seatBack);
    const headrest = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.18, 0.11), metallicEmeraldMat);
    headrest.position.set(sx, 1.49, 0.42);
    bodyGroup.add(headrest);
  }

  // ---- 2. FULL BODY SIDE PANELS WITH REAL WHEEL-WELL CLEARANCE (ZERO TIRE CLIPPING!) ----
  for (const sx of [-1, 1] as const) {
    // Side running board step between front & rear wheels (z: -0.76 to +0.72)
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 1.44), matteFenderMat);
    step.position.set(sx * 1.03, 0.48, -0.02);
    bodyGroup.add(step);

    // Lower emerald rocker sill strictly BETWEEN front & rear wheel wells (z: -0.78 to +0.72)
    const midLowerDoor = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.42, 1.5), metallicEmeraldMat);
    midLowerDoor.position.set(sx * 0.89, 0.78, -0.03);
    bodyGroup.add(midLowerDoor);

    // Rear quarter lower corner behind rear wheel (z: +1.76 to +1.98)
    const rearCornerLower = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.26), metallicEmeraldMat);
    rearCornerLower.position.set(sx * 0.89, 0.78, 1.85);
    bodyGroup.add(rearCornerLower);

    // Upper pearl-white side body belt (sits cleanly at y = 1.00..1.34 ABOVE the 0.90m wheel top!)
    const upperSideBody = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.34, 2.66), pearlWhiteMat);
    upperSideBody.position.set(sx * 0.9, 1.15, 0.64);
    bodyGroup.add(upperSideBody);

    // Inner wheel-well splash backing wall behind each wheel (sits at x = ±0.76, safely inside wheel inner edge 0.82!)
    const wheelWellWall = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.56, 3.84), matteFenderMat);
    wheelWellWall.position.set(sx * 0.76, 0.76, 0.0);
    bodyGroup.add(wheelWellWall);

    // Door handle + silver side trim
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.18), glossBlackTrimMat);
    handle.position.set(sx * 0.99, 1.19, 0.16);
    bodyGroup.add(handle);

    // SCULPTED 3D MATTE-BLACK WHEEL ARCH FENDER FLARES OVER FRONT & REAR WHEELS!
    // Front frontLip uses -0.76 (slopes DOWN toward -Z), rearLip uses +0.76 (slopes DOWN toward +Z)
    for (const wz of [-1.32, 1.24]) {
      const flareGroup = new THREE.Group();
      flareGroup.position.set(sx * 0.99, 0.45, wz);
      bodyGroup.add(flareGroup);

      // Top flat-arch brow cleanly above tire (tire top = 0.45 -> brow at 0.555 = 10.5cm clearance!)
      const topBrow = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.075, 0.64), matteFenderMat);
      topBrow.position.set(0, 0.555, 0);
      flareGroup.add(topBrow);

      // Front sloped flare lip curving cleanly DOWN over front of tire
      const frontLip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.075, 0.38), matteFenderMat);
      frontLip.position.set(0, 0.425, -0.44);
      frontLip.rotation.x = -0.76;
      flareGroup.add(frontLip);

      // Rear sloped flare lip curving cleanly DOWN behind tire + welded mudflap
      const rearLip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.075, 0.38), matteFenderMat);
      rearLip.position.set(0, 0.425, 0.44);
      rearLip.rotation.x = 0.76;
      flareGroup.add(rearLip);

      const mudFlap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.04), rubberTireMat);
      mudFlap.position.set(0, 0.17, 0.57);
      flareGroup.add(mudFlap);
    }

    // Solid front fender shoulder panel bridging hood side to wheel arch & cabin cowl (zero gaps!)
    const frontFenderShoulder = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 1.38), pearlWhiteMat);
    frontFenderShoulder.position.set(sx * 0.84, 1.13, -1.36);
    bodyGroup.add(frontFenderShoulder);
  }

  // ---- 3. SCULPTED HOOD, ICONIC 7-SLOT GRILLE, HEADLIGHTS & OFF-ROAD BUMPER ----
  const hoodMain = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.34, 1.46), pearlWhiteMat);
  hoodMain.position.set(0, 1.1, -1.36);
  hoodMain.castShadow = true;
  bodyGroup.add(hoodMain);

  const hoodBulge = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.08, 1.28), pearlWhiteMat);
  hoodBulge.position.set(0, 1.3, -1.32);
  bodyGroup.add(hoodBulge);

  // Hood side latches
  for (const lx of [-0.79, 0.79]) {
    const latch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.06, 0.14), glossBlackTrimMat);
    latch.position.set(lx, 1.15, -1.78);
    bodyGroup.add(latch);
  }

  // Front Emerald Fascia + 7-Slot Recessed Grille with Chrome Surrounds
  const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.58, 0.16), metallicEmeraldMat);
  frontFascia.position.set(0, 0.99, -2.07);
  bodyGroup.add(frontFascia);
  for (let i = -3; i <= 3; i++) {
    const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.38, 0.04), chromeMat);
    bezel.position.set(i * 0.145, 0.99, -2.145);
    bodyGroup.add(bezel);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.33, 0.05), glossBlackTrimMat);
    slot.position.set(i * 0.145, 0.99, -2.155);
    bodyGroup.add(slot);
  }

  // Headlights, Turn Signals & Volumetric Beams
  const headlightBeamsGroup = new THREE.Group();
  bodyGroup.add(headlightBeamsGroup);
  const beamConeMat = new THREE.MeshBasicMaterial({
    map: beamTex,
    color: 0xfffbeb,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const roadPoolMat = new THREE.MeshBasicMaterial({
    map: roadPoolTex,
    color: 0xfffbeb,
    transparent: true,
    opacity: 0.56,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  for (const hx of [-0.66, 0.66]) {
    const tMat = hx < 0 ? leftTurnMat : rightTurnMat;
    const sx = hx < 0 ? -1 : 1;
    const lampBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.08, 18), glossBlackTrimMat);
    lampBowl.rotation.x = Math.PI / 2;
    lampBowl.position.set(hx, 1.0, -2.14);
    bodyGroup.add(lampBowl);

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.02, 8, 20), ledWhiteMat);
    halo.position.set(hx, 1.0, -2.18);
    bodyGroup.add(halo);
    const proj = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), ledWhiteMat);
    proj.position.set(hx, 1.0, -2.155);
    bodyGroup.add(proj);

    // Amber front turn indicator flush on front emerald fascia beneath each headlamp + side fender marker
    const turn = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.065, 0.05), tMat);
    turn.position.set(hx, 0.79, -2.16);
    bodyGroup.add(turn);
    const sideTurn = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.18), tMat);
    sideTurn.position.set(sx * 1.175, 1.0, -1.52);
    bodyGroup.add(sideTurn);

    // Cone apex at (0,0,0), wide base along -Y -> +PI/2 - 0.055 rotates -Y straight FORWARD along -Z onto the road!
    const beamConeGeo = new THREE.ConeGeometry(1.18, 10.5, 14, 1, true);
    beamConeGeo.translate(0, -5.25, 0);
    const beamCone = new THREE.Mesh(beamConeGeo, beamConeMat);
    beamCone.position.set(hx, 0.99, -2.21);
    beamCone.rotation.x = Math.PI / 2 - 0.055;
    headlightBeamsGroup.add(beamCone);

    const roadPool = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 9.8), roadPoolMat);
    roadPool.rotation.x = -Math.PI / 2;
    roadPool.position.set(hx * 1.04, 0.05, -7.4);
    headlightBeamsGroup.add(roadPool);
  }
  const headlightPointLight = new THREE.PointLight(0xfffbeb, 5.0, 24, 1.5);
  headlightPointLight.position.set(0, 1.15, -5.0);
  headlightBeamsGroup.add(headlightPointLight);

  // Rugged Front Bumper + Skid Plate + Red Tow Hooks + Dynamic Number Plate
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.22, 0.34), matteFenderMat);
  frontBumper.position.set(0, 0.56, -2.18);
  bodyGroup.add(frontBumper);
  const skidPlate = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.16, 0.24), gunmetalAlloyMat);
  skidPlate.position.set(0, 0.44, -2.12);
  skidPlate.rotation.x = 0.45;
  bodyGroup.add(skidPlate);
  for (const tx of [-0.52, 0.52]) {
    const hook = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.018, 6, 12), towHookRedMat);
    hook.position.set(tx, 0.62, -2.35);
    bodyGroup.add(hook);
  }

  let currentPlateLabel = '__init__';
  let activePlateTex: THREE.CanvasTexture = createDynamicNumberPlateTexture('', maxAnisotropy);
  texturesToDispose.push(activePlateTex);
  const numberPlateMat = new THREE.MeshStandardMaterial({
    map: activePlateTex,
    roughness: 0.28,
    metalness: 0.16,
  });
  const setNumberPlateLabel = (nextLabel: string) => {
    const normalized = (nextLabel || '').trim();
    if (normalized === currentPlateLabel) return;
    currentPlateLabel = normalized;
    const prevTex = activePlateTex;
    activePlateTex = createDynamicNumberPlateTexture(normalized, maxAnisotropy);
    numberPlateMat.map = activePlateTex;
    numberPlateMat.needsUpdate = true;
    const idx = texturesToDispose.indexOf(prevTex);
    if (idx >= 0) texturesToDispose.splice(idx, 1);
    texturesToDispose.push(activePlateTex);
    prevTex.dispose();
  };
  currentPlateLabel = '';

  const frontPlateBacking = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.19, 0.03), glossBlackTrimMat);
  frontPlateBacking.position.set(0, 0.56, -2.355);
  bodyGroup.add(frontPlateBacking);
  const frontPlateFace = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.165), numberPlateMat);
  frontPlateFace.position.set(0, 0.56, -2.372);
  frontPlateFace.rotation.y = Math.PI;
  bodyGroup.add(frontPlateFace);

  // Rear Bumper + Solid Tailgate + Dynamic Number Plate
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.24, 0.28), matteFenderMat);
  rearBumper.position.set(0, 0.56, 2.06);
  bodyGroup.add(rearBumper);
  const rearPlateBacking = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.19, 0.03), glossBlackTrimMat);
  rearPlateBacking.position.set(0, 0.56, 2.205);
  bodyGroup.add(rearPlateBacking);
  const rearPlateFace = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.165), numberPlateMat);
  rearPlateFace.position.set(0, 0.56, 2.222);
  bodyGroup.add(rearPlateFace);
  const tailgate = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.78, 0.16), pearlWhiteMat);
  tailgate.position.set(0, 0.96, 1.94);
  bodyGroup.add(tailgate);

  // Rear Tailgate One-Way Glass Window (jet-black opaque from outside +Z, clear white tint from inside -Z!)
  const rearGlassOuter = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.58), oneWayOuterBlackGlassMat);
  rearGlassOuter.position.set(0, 1.66, 1.965);
  bodyGroup.add(rearGlassOuter);
  const rearGlassInner = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.58), oneWayInnerClearGlassMat);
  rearGlassInner.position.set(0, 1.66, 1.955);
  rearGlassInner.rotation.y = Math.PI;
  bodyGroup.add(rearGlassInner);
  const rearHeaderBar = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.12, 0.12), glossBlackTrimMat);
  rearHeaderBar.position.set(0, 1.96, 1.94);
  bodyGroup.add(rearHeaderBar);

  // Spare Tire + SKSSF Cover mounted on solid tailgate bracket
  const spareBracket = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.2, 12), glossBlackTrimMat);
  spareBracket.rotation.x = Math.PI / 2;
  spareBracket.position.set(0, 1.2, 2.06);
  bodyGroup.add(spareBracket);
  const spareTire = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.41, 0.26, 22), rubberTireMat);
  spareTire.rotation.x = Math.PI / 2;
  spareTire.position.set(0, 1.2, 2.18);
  bodyGroup.add(spareTire);
  const spareCoverDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.32, 22),
    new THREE.MeshStandardMaterial({ map: spareTex, roughness: 0.3 })
  );
  spareCoverDisc.position.set(0, 1.2, 2.315);
  bodyGroup.add(spareCoverDisc);

  // Rear Brake, Reverse & Bright Blinking Turn Signals
  for (const [idx, tx] of ([-0.86, 0.86] as const).entries()) {
    const bMat = idx === 0 ? brakeLightMatL : brakeLightMatR;
    const rMat = idx === 0 ? reverseLightMatL : reverseLightMatR;
    const tMat = idx === 0 ? leftTurnMat : rightTurnMat;
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.46, 0.12), glossBlackTrimMat);
    housing.position.set(tx, 1.06, 2.02);
    bodyGroup.add(housing);
    const ledGlow = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.19, 0.05), bMat);
    ledGlow.position.set(tx, 1.16, 2.075);
    bodyGroup.add(ledGlow);
    const rearTurnStrip = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.11, 0.055), tMat);
    rearTurnStrip.position.set(tx, 0.99, 2.078);
    bodyGroup.add(rearTurnStrip);
    const revStrip = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.065, 0.05), rMat);
    revStrip.position.set(tx, 0.88, 2.075);
    bodyGroup.add(revStrip);
  }

  // ---- 4. FLUSH PILLARS, WINDSHIELD FRAME, WIPERS, CONNECTED MIRRORS & HARD-TOP ROOF ----
  for (const px of [-0.9, 0.9]) {
    const sx = px < 0 ? -1 : 1;
    // Sloped A-pillar: +0.24 tilts +Y BACKWARD so bottom meets cowl (z=-0.63) & top meets roof (z=-0.46)!
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.74, 0.1), pearlWhiteMat);
    aPillar.position.set(px, 1.65, -0.545);
    aPillar.rotation.x = 0.24;
    bodyGroup.add(aPillar);

    // B-pillar & C-pillar joining roof flush
    for (const pz of [0.5, 1.92]) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.74, 0.13), glossBlackTrimMat);
      p.position.set(px, 1.66, pz);
      bodyGroup.add(p);
    }

    // Side rear quarter & front door ONE-WAY glass (jet-black opaque outside, clear white tint inside!)
    const rearWinOuter = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.62), oneWayOuterBlackGlassMat);
    rearWinOuter.position.set(px * 1.025, 1.66, 1.21);
    rearWinOuter.rotation.y = px < 0 ? -Math.PI / 2 : Math.PI / 2;
    bodyGroup.add(rearWinOuter);
    const rearWinInner = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.62), oneWayInnerClearGlassMat);
    rearWinInner.position.set(px * 1.005, 1.66, 1.21);
    rearWinInner.rotation.y = px < 0 ? Math.PI / 2 : -Math.PI / 2;
    bodyGroup.add(rearWinInner);

    const frontDoorWinOuter = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), oneWayOuterBlackGlassMat);
    frontDoorWinOuter.position.set(px * 1.025, 1.66, -0.02);
    frontDoorWinOuter.rotation.y = px < 0 ? -Math.PI / 2 : Math.PI / 2;
    bodyGroup.add(frontDoorWinOuter);
    const frontDoorWinInner = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.6), oneWayInnerClearGlassMat);
    frontDoorWinInner.position.set(px * 1.005, 1.66, -0.02);
    frontDoorWinInner.rotation.y = px < 0 ? Math.PI / 2 : -Math.PI / 2;
    bodyGroup.add(frontDoorWinInner);

    // Wing mirror bolted directly onto lower A-pillar/door front corner (ZERO floating!)
    const tMat = px < 0 ? leftTurnMat : rightTurnMat;
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.05), glossBlackTrimMat);
    mirrorArm.position.set(sx * 1.04, 1.38, -0.59);
    bodyGroup.add(mirrorArm);
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 0.08), pearlWhiteMat);
    mirror.position.set(sx * 1.19, 1.4, -0.59);
    bodyGroup.add(mirror);
    const mTurn = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.036, 0.03), tMat);
    mTurn.position.set(sx * 1.19, 1.4, -0.638);
    bodyGroup.add(mTurn);
  }

  // Windshield top & bottom frame bars + twin wiper blades flush with sloped glass
  const windshieldTopBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.12), pearlWhiteMat);
  windshieldTopBar.position.set(0, 2.0, -0.46);
  bodyGroup.add(windshieldTopBar);
  const windshieldBotBar = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.1, 0.18), pearlWhiteMat);
  windshieldBotBar.position.set(0, 1.3, -0.64);
  bodyGroup.add(windshieldBotBar);

  for (const wx of [-0.32, 0.28]) {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.022, 0.024), glossBlackTrimMat);
    wiper.position.set(wx, 1.37, -0.635);
    wiper.rotation.x = 0.24;
    wiper.rotation.z = 0.08;
    bodyGroup.add(wiper);
  }

  const hardTopRoof = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.12, 2.48), glossBlackTrimMat);
  hardTopRoof.position.set(0, 2.04, 0.74);
  bodyGroup.add(hardTopRoof);

  // Front Windshield ONE-WAY Glass:
  // Looking from OUTSIDE (-Z), outer pane faces -Z -> pure glossy jet-black opaque!
  // Looking from INSIDE Cockpit POV (+Z -> -Z), inner pane faces +Z -> crystal-clear white tint!
  const windshieldPivot = new THREE.Group();
  windshieldPivot.position.set(0, 1.65, -0.545);
  windshieldPivot.rotation.x = 0.24;
  const windshieldOuter = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.72), oneWayOuterBlackGlassMat);
  windshieldOuter.rotation.y = Math.PI;
  windshieldOuter.position.z = -0.008;
  windshieldPivot.add(windshieldOuter);
  const windshieldInner = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.72), oneWayInnerClearGlassMat);
  windshieldInner.position.z = 0.008;
  windshieldPivot.add(windshieldInner);

  // Functional 3D Windshield Wipers mounted on bottom cowl (sweep smoothly in rain/floods!)
  const wiperMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.55 });
  const buildWiperArm = (pivotX: number) => {
    const g = new THREE.Group();
    g.position.set(pivotX, -0.32, -0.025);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.54, 0.022), wiperMat);
    arm.position.set(0, 0.27, 0);
    g.add(arm);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.36, 0.018), wiperMat);
    blade.position.set(0, 0.36, 0.008);
    g.add(blade);
    g.rotation.z = 0.92;
    windshieldPivot.add(g);
    return g;
  };
  const wiperLeft = buildWiperArm(-0.42);
  const wiperRight = buildWiperArm(0.28);

  bodyGroup.add(windshieldPivot);

  // ---- 5. DASHBOARD & SWAPPABLE STEERING COLUMN/WHEEL ----
  const dashBody = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.36, 0.46), charcoalCockpitMat);
  dashBody.position.set(0, 1.12, -0.44);
  bodyGroup.add(dashBody);

  const ambientStripMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 1.4,
  });
  const ambientStrip = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.024, 0.025), ambientStripMat);
  ambientStrip.position.set(0, 1.25, -0.2);
  bodyGroup.add(ambientStrip);

  const dashScreenMat = new THREE.MeshStandardMaterial({
    map: dashTex,
    emissive: 0x065f46,
    emissiveIntensity: 0.52,
  });
  const dashScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.24), dashScreenMat);
  dashScreen.position.set(0.32, 1.15, -0.194);
  bodyGroup.add(dashScreen);

  const steerCol = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.36, 10), glossBlackTrimMat);
  steerCol.position.set(0.38, 1.13, -0.22);
  steerCol.rotation.x = Math.PI / 2 - 0.34;
  bodyGroup.add(steerCol);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(0.38, 1.21, -0.06);
  steeringWheel.rotation.x = -0.34;
  bodyGroup.add(steeringWheel);

  steeringWheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.026, 10, 28), charcoalCockpitMat));
  const topGold = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.056, 0.058), goldAccentMat);
  topGold.position.set(0, 0.215, 0);
  steeringWheel.add(topGold);
  steeringWheel.add(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.022), gunmetalAlloyMat));
  const spokeV = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.18, 0.022), gunmetalAlloyMat);
  spokeV.position.set(0, -0.105, 0);
  steeringWheel.add(spokeV);
  const hubCap = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.04, 16), metallicEmeraldMat);
  hubCap.rotation.x = Math.PI / 2;
  steeringWheel.add(hubCap);

  // ---- 6. 5-SPOKE DEEP-DISH ALLOY WHEELS (ZERO CLIPPING!) ----
  const wheelRadius = 0.45;
  const wheels: THREE.Group[] = [];
  const frontWheelPivots: THREE.Group[] = [];

  for (const wc of [
    { x: -0.98, z: -1.32, front: true },
    { x: 0.98, z: -1.32, front: true },
    { x: -0.98, z: 1.24, front: false },
    { x: 0.98, z: 1.24, front: false },
  ]) {
    const pivot = new THREE.Group();
    pivot.position.set(wc.x, wheelRadius, wc.z);
    root.add(pivot);
    if (wc.front) frontWheelPivots.push(pivot);

    const spinGroup = buildDetailedAlloyWheel(
      wheelRadius,
      0.32,
      rubberTireMat,
      gunmetalAlloyMat,
      metallicEmeraldMat,
      5
    );
    pivot.add(spinGroup);
    wheels.push(spinGroup);
  }

  // ---- 7. FENDER-MOUNTED FLAGPOLE & AUTHENTIC WAVING SKSSF FLAG (TOGGLEABLE RIGGING PART!) ----
  const flagRigGroup = new THREE.Group();
  bodyGroup.add(flagRigGroup);
  const flagMount = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.1, 0.12), glossBlackTrimMat);
  flagMount.position.set(-0.82, 1.24, -1.84);
  flagRigGroup.add(flagMount);
  const flagpole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.18, 10), chromeMat);
  flagpole.position.set(-0.82, 1.84, -1.84);
  flagRigGroup.add(flagpole);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 12), goldAccentMat);
  finial.position.set(-0.82, 2.44, -1.84);
  flagRigGroup.add(finial);

  const flagModule = new THREE.Group();
  flagModule.position.set(-0.82, 2.15, -1.84);
  flagRigGroup.add(flagModule);
  const flagW = 0.84;
  const flagH = 0.52;
  // Left-facing side (-X): blue canton at flagpole (left), "SKSSF" reads left-to-right
  const flagGeo = new THREE.PlaneGeometry(flagW, flagH, 14, 6);
  flagGeo.translate(flagW / 2, 0, 0);
  flagGeo.rotateY(-Math.PI / 2);
  flagGeo.translate(-0.0025, 0, 0);
  const flagRestPos = new Float32Array(flagGeo.attributes.position.array);
  flagModule.add(
    new THREE.Mesh(
      flagGeo,
      new THREE.MeshStandardMaterial({ map: flagTex, roughness: 0.45, side: THREE.FrontSide })
    )
  );
  // Right-facing side (+X): blue canton at flagpole (right), "SKSSF" ALSO reads forward left-to-right!
  const flagGeoBack = new THREE.PlaneGeometry(flagW, flagH, 14, 6);
  flagGeoBack.translate(-flagW / 2, 0, 0);
  flagGeoBack.rotateY(Math.PI / 2);
  flagGeoBack.translate(0.0025, 0, 0);
  const flagRestPosBack = new Float32Array(flagGeoBack.attributes.position.array);
  flagModule.add(
    new THREE.Mesh(
      flagGeoBack,
      new THREE.MeshStandardMaterial({ map: flagTexBack, roughness: 0.45, side: THREE.FrontSide })
    )
  );

  // ---- 8. ROOF-RACK BOLTED PA HORN LOUDSPEAKERS (TOGGLEABLE RIGGING PART!) ----
  const speakerRigGroup = new THREE.Group();
  bodyGroup.add(speakerRigGroup);
  // Two longitudinal roof rack rails + crossbars bolted to hardTopRoof (top at y = 2.10)
  for (const rx of [-0.76, 0.76]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 2.08), glossBlackTrimMat);
    rail.position.set(rx, 2.13, 0.68);
    speakerRigGroup.add(rail);
  }
  for (const rz of [0.16, 0.56]) {
    const crossbar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.045, 0.07), glossBlackTrimMat);
    crossbar.position.set(0, 2.13, rz);
    speakerRigGroup.add(crossbar);
  }

  const speakerModule = new THREE.Group();
  speakerModule.position.set(0, 2.12, 0.36);
  speakerRigGroup.add(speakerModule);
  const paConsole = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.5), metallicEmeraldMat);
  paConsole.position.set(0, 0.08, 0);
  speakerModule.add(paConsole);

  const hornOuterMat = new THREE.MeshPhysicalMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.14,
    side: THREE.DoubleSide,
  });
  const hornInnerMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });

  for (const hp of [
    { x: -0.34, z: -0.34, dirZ: -1 },
    { x: 0.34, z: -0.34, dirZ: -1 },
    { x: 0, z: 0.34, dirZ: 1 },
  ]) {
    const hGroup = new THREE.Group();
    hGroup.position.set(hp.x, 0.26, hp.z);
    if (hp.dirZ === 1) hGroup.rotation.y = Math.PI;
    speakerModule.add(hGroup);

    // Solid vertical mount post connecting each horn down to the PA console
    const hPost = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.2, 8), glossBlackTrimMat);
    hPost.position.set(0, -0.1, 0.12);
    hGroup.add(hPost);

    const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.075, 0.44, 18, 1, true), hornOuterMat);
    bell.rotation.x = -Math.PI / 2;
    hGroup.add(bell);
    const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.064, 0.38, 16, 1, true), hornInnerMat);
    liner.rotation.x = -Math.PI / 2;
    liner.position.z = -0.015;
    hGroup.add(liner);
    const driverCap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 0.16, 14), glossBlackTrimMat);
    driverCap.rotation.x = Math.PI / 2;
    driverCap.position.z = 0.24;
    hGroup.add(driverCap);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.224, 0.024, 8, 20), metallicEmeraldMat);
    rim.position.z = -0.22;
    hGroup.add(rim);
    const plug = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.18, 12), goldAccentMat);
    plug.rotation.x = -Math.PI / 2;
    plug.position.z = -0.04;
    hGroup.add(plug);
  }

  const soundWaveRings: THREE.Mesh[] = [];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.35, 22),
      new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    ring.position.set(0, 0.26, -0.78 - i * 0.48);
    speakerModule.add(ring);
    soundWaveRings.push(ring);
  }

  // ---- 9. FLUSH SIDE BANNERS (TOGGLEABLE RIGGING PART!) ----
  const stickerRigGroup = new THREE.Group();
  bodyGroup.add(stickerRigGroup);
  const bannerMat = new THREE.MeshStandardMaterial({
    map: bannerTex,
    roughness: 0.32,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const bannerL = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.34), bannerMat);
  bannerL.position.set(-0.976, 0.8, -0.03);
  bannerL.rotation.y = -Math.PI / 2;
  stickerRigGroup.add(bannerL);
  const bannerR = new THREE.Mesh(new THREE.PlaneGeometry(1.36, 0.34), bannerMat);
  bannerR.position.set(0.976, 0.8, -0.03);
  bannerR.rotation.y = Math.PI / 2;
  stickerRigGroup.add(bannerR);

  // Mounted Rear Amplifier Box + LED VU Meter (TOGGLEABLE RIGGING PART!)
  const ampRigGroup = new THREE.Group();
  bodyGroup.add(ampRigGroup);
  const ampBox = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.34, 0.44), glossBlackTrimMat);
  ampBox.position.set(0, 0.82, 1.24);
  ampRigGroup.add(ampBox);
  const ampLedMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: 0x10b981,
    emissiveIntensity: 1.2,
  });
  const ampMeter = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.08, 0.04), ampLedMat);
  ampMeter.position.set(0, 0.88, 1.01);
  ampRigGroup.add(ampMeter);

  return {
    root,
    bodyGroup,
    wheels,
    frontWheelPivots,
    steeringWheel,
    steerCol,
    dashScreen,
    flagRigGroup,
    flagModule,
    flagGeo,
    flagRestPos,
    flagGeoBack,
    flagRestPosBack,
    speakerRigGroup,
    speakerModule,
    stickerRigGroup,
    ampRigGroup,
    soundWaveRings,
    headlightLedMat: ledWhiteMat,
    headlightBeamsGroup,
    headlightPointLight,
    dashScreenMat,
    brakeLightMats: [brakeLightMatL, brakeLightMatR],
    reverseLightMats: [reverseLightMatL, reverseLightMatR],
    leftTurnMat,
    rightTurnMat,
    ambientStripMat,
    ampLedMat,
    wiperLeft,
    wiperRight,
    setNumberPlateLabel,
  };
}

