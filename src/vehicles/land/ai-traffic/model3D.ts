/**
 * Strictly Aniconic AI Traffic Fleet 3D Models (Closed-Cabin Cars, Vans, Jeeps, Emergency & Utility — ZERO Two-Wheelers)
 */
import * as THREE from 'three';
import type { KeralaCityVehicleId } from '../../../storage/passes-rewards/featureUnlockStore';
import {
  buildDetailedAlloyWheel,
  createExtrudedSideProfile,
  createOneWayBlackGlassMaterial,
  createVehicleBuilderContext,
  makeCarPaint,
  type SculptedVehicleBundle,
} from '../../shared/materials';
import {
  createCarGrilleTexture,
  createContactShadowTexture,
  createDynamicNumberPlateTexture,
} from '../../../world/infrastructure/textures';
import { buildRegularCarSuvModel } from '../skssf-jeep/regularSuvModel3D';
import { buildAmbulanceModel } from '../ambulance/model3D';
import { buildFireTruckModel } from '../fire-truck/model3D';
import { buildJcbExcavatorModel } from '../jcb-excavator/model3D';
import { buildKeralaBusModel } from '../kairali-buses/model3D';
import type { KeralaBusLiveryId } from '../kairali-buses/busSpecs';
import { buildKeralaCarTaxiModel, buildKeralaAutoTaxiModel } from '../kairali-taxis/model3D';

function buildSculptedCityVehicle(kind: KeralaCityVehicleId, tintOverride?: number): SculptedVehicleBundle {
  const ctx = createVehicleBuilderContext();
  if (kind === 'ambulance') return buildAmbulanceModel(ctx, tintOverride);
  if (kind === 'fireforce') return buildFireTruckModel(ctx, tintOverride);
  if (kind === 'jcb') return buildJcbExcavatorModel(ctx, tintOverride);
  return buildRegularCarSuvModel(ctx, tintOverride);
}

export interface TrafficMeshBundle {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  wheelRadius: number;
  nightBeamGroup?: THREE.Group;
  headlightMat?: THREE.MeshStandardMaterial;
  taillightMat?: THREE.MeshStandardMaterial;
  sirenRed?: THREE.MeshStandardMaterial;
  sirenBlue?: THREE.MeshStandardMaterial;
}

/**
 * Builds ONLY closed-cabin aniconic fleet traffic vehicles (Jeep, Ambulance, Fire Force, JCB,
 * Utility Van, Authentic Kerala Buses across 8 liveries, Free Car Taxi & Closed-Cabin Auto Taxi)
 * with opaque glossy jet-black tinted glass and night-activated volumetric headlight beams.
 * ZERO two-wheelers or police vehicles!
 */
export function buildAniconicTrafficMesh(
  kind: 'jeep' | 'ambulance' | 'fireforce' | 'jcb' | 'van' | 'bus' | 'car_taxi' | 'auto_taxi',
  colorHex: number,
  maxAnisotropy: number,
  texturesToDispose: THREE.Texture[],
  plateLabel = '',
  busLiveryId: KeralaBusLiveryId = 'ksrtc_ordinary'
): TrafficMeshBundle {
  const g = new THREE.Group();

  const attachNumberPlates = (frontZ: number, rearZ: number, plateY: number) => {
    const pTex = createDynamicNumberPlateTexture(plateLabel, maxAnisotropy);
    texturesToDispose.push(pTex);
    const pMat = new THREE.MeshStandardMaterial({ map: pTex, roughness: 0.3, metalness: 0.15 });
    const fPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.155), pMat);
    fPlate.position.set(0, plateY, frontZ);
    fPlate.rotation.y = Math.PI;
    g.add(fPlate);
    const rPlate = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.155), pMat);
    rPlate.position.set(0, plateY, rearZ);
    g.add(rPlate);
  };

let _beamConeMat: THREE.MeshBasicMaterial | null = null;
let _beamPoolMat: THREE.MeshBasicMaterial | null = null;
let _beamConeGeo: THREE.ConeGeometry | null = null;
let _beamPoolGeo: THREE.PlaneGeometry | null = null;
let _vanRubberMat: THREE.MeshStandardMaterial | null = null;
let _vanTrimMat: THREE.MeshStandardMaterial | null = null;
let _vanAlloyMat: THREE.MeshStandardMaterial | null = null;
let _vanChromeMat: THREE.MeshStandardMaterial | null = null;

  // Shared night headlight beam cone helper facing -Z forward
  const buildNightBeams = (frontZ: number, lampY: number, halfSpanX: number): THREE.Group => {
    const bg = new THREE.Group();
    if (!_beamConeMat) {
      _beamConeMat = new THREE.MeshBasicMaterial({
        color: 0xfffbeb,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
    }
    if (!_beamPoolMat) {
      _beamPoolMat = new THREE.MeshBasicMaterial({
        color: 0xfef9c3,
        transparent: true,
        opacity: 0.34,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
    }
    if (!_beamConeGeo) {
      _beamConeGeo = new THREE.ConeGeometry(0.95, 8.2, 10, 1, true);
      _beamConeGeo.translate(0, -4.1, 0);
    }
    if (!_beamPoolGeo) {
      _beamPoolGeo = new THREE.PlaneGeometry(3.1, 7.6);
    }
    for (const hx of [-halfSpanX, halfSpanX]) {
      const cone = new THREE.Mesh(_beamConeGeo, _beamConeMat);
      cone.position.set(hx, lampY, frontZ);
      cone.rotation.x = Math.PI / 2 - 0.06;
      bg.add(cone);
    }
    const pool = new THREE.Mesh(_beamPoolGeo, _beamPoolMat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(0, 0.06, frontZ - 4.4);
    bg.add(pool);
    bg.visible = false;
    return bg;
  };

  if (kind === 'bus' || kind === 'car_taxi' || kind === 'auto_taxi') {
    const ctx = createVehicleBuilderContext();
    const built =
      kind === 'bus'
        ? buildKeralaBusModel(ctx, busLiveryId)
        : kind === 'car_taxi'
        ? buildKeralaCarTaxiModel(ctx)
        : buildKeralaAutoTaxiModel(ctx);
    built.root.rotation.y = Math.PI;
    g.add(built.root);
    const frontZ = kind === 'bus' ? -4.25 : kind === 'car_taxi' ? -2.2 : -1.45;
    const rearZ = kind === 'bus' ? 4.25 : kind === 'car_taxi' ? 2.2 : 1.35;
    const lampY = kind === 'bus' ? 1.12 : 0.74;
    const nightBeamGroup = buildNightBeams(frontZ, lampY, kind === 'auto_taxi' ? 0.15 : 0.75);
    g.add(nightBeamGroup);
    attachNumberPlates(frontZ - 0.05, rearZ + 0.05, kind === 'bus' ? 0.72 : 0.48);
    return {
      group: g,
      wheels: built.wheels,
      wheelRadius: kind === 'bus' ? 0.54 : kind === 'car_taxi' ? 0.38 : 0.28,
      nightBeamGroup,
      headlightMat: built.headlampMat,
      taillightMat: built.tailLampMat,
    };
  }

  if (kind === 'jeep' || kind === 'ambulance' || kind === 'fireforce' || kind === 'jcb') {
    const sculptedKind: KeralaCityVehicleId = kind === 'jeep' ? 'car' : kind;
    const built = buildSculptedCityVehicle(sculptedKind, colorHex);
    // buildSculptedCityVehicle faces +Z; road traffic faces -Z forward!
    built.root.rotation.y = Math.PI;
    g.add(built.root);
    const frontZ = kind === 'fireforce' ? -2.45 : kind === 'ambulance' ? -2.35 : -2.0;
    const rearZ = kind === 'fireforce' ? 2.48 : kind === 'ambulance' ? 2.38 : 2.02;
    const lampY = kind === 'jcb' ? 1.15 : 0.94;
    const nightBeamGroup = buildNightBeams(frontZ, lampY, 0.68);
    g.add(nightBeamGroup);
    attachNumberPlates(frontZ - 0.05, rearZ + 0.05, kind === 'jcb' ? 0.68 : 0.5);
    return {
      group: g,
      wheels: built.wheels,
      wheelRadius: kind === 'jcb' ? 0.58 : kind === 'fireforce' ? 0.52 : 0.46,
      nightBeamGroup,
      headlightMat: built.headlampMat,
      taillightMat: built.tailLampMat,
      sirenRed: built.sirenRed,
      sirenBlue: built.sirenBlue,
    };
  }

  // Closed-Cabin Utility Van (pure glossy jet-black tinted glass + night beams!)
  const wheels: THREE.Object3D[] = [];
  const shadowTex = createContactShadowTexture();
  texturesToDispose.push(shadowTex);
  const grilleTex = createCarGrilleTexture('#CBD5E1', maxAnisotropy);
  texturesToDispose.push(grilleTex);

  if (!_vanRubberMat) _vanRubberMat = new THREE.MeshStandardMaterial({ color: 0x0f141e, roughness: 0.9 });
  if (!_vanTrimMat) _vanTrimMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.55, metalness: 0.25 });
  if (!_vanAlloyMat) _vanAlloyMat = new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.2, metalness: 0.9 });
  if (!_vanChromeMat) _vanChromeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.14, metalness: 0.94 });
  const rubberMat = _vanRubberMat;
  const trimBlackMat = _vanTrimMat;
  const alloyMat = _vanAlloyMat;
  const chromeMat = _vanChromeMat;
  const tintedGlassMat = createOneWayBlackGlassMaterial();
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.55,
    roughness: 0.1,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.55,
    roughness: 0.2,
  });
  const paintMat = makeCarPaint(colorHex, 0.32, 0.22);

  const bodyWidth = 1.88;
  const wheelRadius = 0.37;
  const wheelZFront = -1.24;
  const wheelZRear = 1.24;

  const sh = new THREE.Mesh(
    new THREE.PlaneGeometry(bodyWidth * 1.4, 5.1),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  sh.rotation.x = -Math.PI / 2;
  sh.position.y = 0.022;
  g.add(sh);

  const vanProfile: [number, number][] = [
    [-2.04, 0.38],
    [-2.04, 0.92],
    [-1.62, 1.08],
    [-1.12, 1.88],
    [1.82, 1.88],
    [1.98, 1.68],
    [1.98, 0.42],
  ];
  const bodyGeo = createExtrudedSideProfile(vanProfile, bodyWidth, 0.065);
  g.add(new THREE.Mesh(bodyGeo, paintMat));

  // Glossy black windshield & side/rear windows + sculpted pillars, wing mirrors, wheel arches & handles
  const ws = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.86, 0.66, 0.06), tintedGlassMat);
  ws.position.set(0, 1.44, -1.39);
  ws.rotation.x = -0.58;
  g.add(ws);
  const rearWin = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 0.82, 0.54, 0.05), tintedGlassMat);
  rearWin.position.set(0, 1.42, 1.98);
  g.add(rearWin);
  for (const sx of [-1, 1] as const) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.56, 2.55), tintedGlassMat);
    sw.position.set(sx * (bodyWidth * 0.495), 1.44, 0.25);
    g.add(sw);
    // B & C window pillars
    for (const pz of [-0.36, 0.58]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.1), paintMat);
      pil.position.set(sx * (bodyWidth * 0.5), 1.44, pz);
      g.add(pil);
    }
    // Side wing mirrors
    const mirrorArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.08), trimBlackMat);
    mirrorArm.position.set(sx * (bodyWidth * 0.54), 1.18, -1.12);
    g.add(mirrorArm);
    const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.14), paintMat);
    mirrorCap.position.set(sx * (bodyWidth * 0.62), 1.2, -1.1);
    g.add(mirrorCap);
    // Sculpted side door seams, handles & beltline rub strip
    for (const seamZ of [-1.02, -0.24, 0.72]) {
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.96, 0.03), trimBlackMat);
      seam.position.set(sx * (bodyWidth * 0.506), 0.92, seamZ);
      g.add(seam);
    }
    for (const hz of [-0.52, 0.36]) {
      const hdl = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.18), chromeMat);
      hdl.position.set(sx * (bodyWidth * 0.515), 1.0, hz);
      g.add(hdl);
    }
    const rubStrip = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 2.6), trimBlackMat);
    rubStrip.position.set(sx * (bodyWidth * 0.505), 0.72, 0.02);
    g.add(rubStrip);
    // Wheel-well fender arches
    for (const wz of [wheelZFront, wheelZRear]) {
      const arch = new THREE.Mesh(new THREE.TorusGeometry(wheelRadius + 0.07, 0.05, 7, 14, Math.PI), trimBlackMat);
      arch.rotation.y = Math.PI / 2;
      arch.position.set(sx * (bodyWidth * 0.5), wheelRadius + 0.03, wz);
      g.add(arch);
    }
  }

  // Grille, Bumpers, Fog Lamps, Headlights & Taillights
  const grilleMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.96, 0.24),
    new THREE.MeshStandardMaterial({ map: grilleTex, roughness: 0.3 })
  );
  grilleMesh.position.set(0, 0.72, -2.06);
  grilleMesh.rotation.y = Math.PI;
  g.add(grilleMesh);
  const fBump = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 1.02, 0.2, 0.2), trimBlackMat);
  fBump.position.set(0, 0.46, -2.04);
  g.add(fBump);
  const rBump = new THREE.Mesh(new THREE.BoxGeometry(bodyWidth * 1.02, 0.2, 0.2), trimBlackMat);
  rBump.position.set(0, 0.46, 2.0);
  g.add(rBump);
  const frontSkid = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.1, 0.12), alloyMat);
  frontSkid.position.set(0, 0.36, -2.1);
  g.add(frontSkid);
  for (const lx of [-0.68, 0.68]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), headlightMat);
    hl.position.set(lx, 0.76, -2.04);
    g.add(hl);
    const fog = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.06, 10), headlightMat);
    fog.rotation.x = Math.PI / 2;
    fog.position.set(lx * 0.92, 0.48, -2.13);
    g.add(fog);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 0.08), taillightMat);
    tl.position.set(lx, 0.86, 2.0);
    g.add(tl);
  }
  for (const rx of [-0.56, 0.56]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 2.3), chromeMat);
    rail.position.set(rx, 1.92, 0.35);
    g.add(rail);
  }
  for (const [wx, wz] of [
    [-bodyWidth * 0.495, wheelZFront],
    [bodyWidth * 0.495, wheelZFront],
    [-bodyWidth * 0.495, wheelZRear],
    [bodyWidth * 0.495, wheelZRear],
  ]) {
    const w = buildDetailedAlloyWheel(wheelRadius, 0.22, rubberMat, alloyMat, trimBlackMat, 5);
    w.position.set(wx, wheelRadius, wz);
    g.add(w);
    wheels.push(w);
  }

  const nightBeamGroup = buildNightBeams(-2.06, 0.78, 0.68);
  g.add(nightBeamGroup);
  attachNumberPlates(-2.155, 2.115, 0.48);

  return { group: g, wheels, wheelRadius, nightBeamGroup, headlightMat, taillightMat };
}
