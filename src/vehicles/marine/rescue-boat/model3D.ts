/**
 * Standalone 3D Model Builder — buildRescueBoatModel
 */
import * as THREE from 'three';
import {
  extrudeSideProfile,
  makeCarPaint,
  makeContactShadow,
  makeOneWayWindowPane,
  type SculptedVehicleBundle,
  type VehicleBuilderContext,
} from '../../shared/materials';

export function buildRescueBoatModel(
  ctx: VehicleBuilderContext,
  tintOverride?: number
): SculptedVehicleBundle {
  const {
    root,
    bodyGroup,
    wheels,
    glassMeshes,
    tireMat,
    alloyMat,
    darkTrimMat,
    glassMat,
    goldAccentMat,
    headlampMat,
    tailLampMat,
    addWheel,
  } = ctx;
  void tireMat;
  void alloyMat;
  void darkTrimMat;
  void glassMat;
  void goldAccentMat;
  void headlampMat;
  void tailLampMat;
  void addWheel;
  void wheels;
  void glassMeshes;
  void tintOverride;
  void extrudeSideProfile;
  void makeCarPaint;
  void makeContactShadow;
  void makeOneWayWindowPane;

    const hullMat = makeCarPaint(tintOverride ?? 0xea580c, 0.28, 0.24);
    const hullLowerMat = makeCarPaint(0x0f172a, 0.35, 0.32);
    const deckMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52, metalness: 0.08 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.22, metalness: 0.85 });
    const pontoonMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.44, metalness: 0.1 });
    const whiteStripeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28 });
    const greenStripeMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.3 });

    // Sculpted V-hull (bow at +Z, stern at -Z)
    const hullShape = new THREE.Shape();
    hullShape.moveTo(0, 3.05);
    hullShape.quadraticCurveTo(1.22, 1.85, 1.32, -0.35);
    hullShape.lineTo(1.24, -2.55);
    hullShape.lineTo(-1.24, -2.55);
    hullShape.lineTo(-1.32, -0.35);
    hullShape.quadraticCurveTo(-1.22, 1.85, 0, 3.05);

    const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.12,
      bevelSegments: 2,
    });
    hullGeo.rotateX(Math.PI / 2);
    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.position.y = 0.78;
    hull.castShadow = true;
    bodyGroup.add(hull);

    // Dark waterline keel
    const keelGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: 0.28,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.06,
      bevelSegments: 1,
    });
    keelGeo.rotateX(Math.PI / 2);
    const keel = new THREE.Mesh(keelGeo, hullLowerMat);
    keel.scale.set(0.95, 1, 0.95);
    keel.position.y = 0.22;
    bodyGroup.add(keel);

    // Anti-slip deck floor
    const deck = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 4.1), deckMat);
    deck.position.set(0, 0.86, -0.32);
    bodyGroup.add(deck);

    // Side inflatable rescue fenders / tubes
    for (const sx of [-1.26, 1.26]) {
      const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 4.0, 12), pontoonMat);
      tube.rotation.x = Math.PI / 2;
      tube.position.set(sx, 0.76, -0.2);
      bodyGroup.add(tube);

      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 3.4), whiteStripeMat);
      stripe.position.set(sx + (sx > 0 ? 0.2 : -0.2), 0.78, -0.2);
      bodyGroup.add(stripe);

      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 3.5, 8), railMat);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(sx * 0.82, 1.26, -0.35);
      bodyGroup.add(rail);
    }

    // Enclosed Rescue Pilot Cabin with uniform One-Way Jet-Black Glass (opaque outside, transparent inside POV)
    const cabinBase = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.65, 1.85), deckMat);
    cabinBase.position.set(0, 1.22, 0.42);
    bodyGroup.add(cabinBase);

    const cabinStripe = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.16, 1.88), greenStripeMat);
    cabinStripe.position.set(0, 1.06, 0.42);
    bodyGroup.add(cabinStripe);

    const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.68, 1.72), glassMat);
    cabinGlass.position.set(0, 1.82, 0.42);
    bodyGroup.add(cabinGlass);
    glassMeshes.push(cabinGlass);

    const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.12, 2.02), hullMat);
    cabinRoof.position.set(0, 2.2, 0.4);
    bodyGroup.add(cabinRoof);

    // Roof amber/red rescue lightbar & spotlight housing
    const beaconBar = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.14, 0.24), headlampMat);
    beaconBar.position.set(0, 2.34, 0.82);
    bodyGroup.add(beaconBar);

    // Night Marine Spotlight Cone (toggled via Marine Controls)
    const spotMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const boatSpotlightCone = new THREE.Mesh(new THREE.ConeGeometry(2.6, 15, 16, 1, true), spotMat);
    boatSpotlightCone.rotation.x = -Math.PI / 2 + 0.14;
    boatSpotlightCone.position.set(0, 1.55, 8.6);
    boatSpotlightCone.visible = false;
    bodyGroup.add(boatSpotlightCone);

    // 6 Compact Scaled Relief Supply Crates neatly stowed on aft cargo deck
    const boatCargoCrates: THREE.Mesh[] = [];
    const crateMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.48, metalness: 0.08 });
    const crateCrossMat = new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.35 });
    const crateOffsets: Array<[number, number, number]> = [
      [-0.44, 1.15, -0.82],
      [0.44, 1.15, -0.82],
      [-0.44, 1.15, -1.56],
      [0.44, 1.15, -1.56],
      [-0.44, 1.62, -1.18],
      [0.44, 1.62, -1.18],
    ];
    for (const [cx, cy, cz] of crateOffsets) {
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.44, 0.58), crateMat);
      crate.position.set(cx, cy, cz);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.1, 0.6), crateCrossMat);
      crate.add(band);
      crate.visible = false;
      bodyGroup.add(crate);
      boatCargoCrates.push(crate);
    }

    // Twin Outboard Motors + Rotating Propeller Group at Stern
    const motorHousing = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.84, 0.42), darkTrimMat);
    motorHousing.position.set(0, 0.86, -2.72);
    bodyGroup.add(motorHousing);

    const boatPropellerGroup = new THREE.Group();
    boatPropellerGroup.position.set(0, 0.34, -2.92);
    for (let i = 0; i < 3; i++) {
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 0.05), alloyMat);
      blade.rotation.z = (i * Math.PI * 2) / 3;
      boatPropellerGroup.add(blade);
    }
    bodyGroup.add(boatPropellerGroup);

    // Life-ring buoys mounted on rear cabin sides (inanimate rescue gear)
    const ringMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45 });
    for (const sx of [-0.94, 0.94]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 8, 16), ringMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(sx, 1.32, 0.15);
      bodyGroup.add(ring);
    }

    return {
      root,
      bodyGroup,
      wheels,
      glassMeshes,
      headlampMat,
      tailLampMat,
      boatSpotlightCone,
      boatCargoCrates,
      boatPropellerGroup,
    };
}
