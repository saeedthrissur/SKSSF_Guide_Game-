import * as THREE from 'three';
import {
  buildDetailedAlloyWheel,
  makeCarPaint,
  type SculptedVehicleBundle,
  type VehicleBuilderContext,
} from '../../shared/materials';

/**
 * Isolated Single-Entity 3D Vehicle: Aniconic Concrete Mixer Truck
 * Features continuously rotating helical striped drum (`mixerDrum`) and rear discharge chute.
 */
export function buildCementMixerModel(
  ctx: VehicleBuilderContext,
  tintOverride?: number
): SculptedVehicleBundle {
  const root = new THREE.Group();
  root.name = 'vehicle_cement_mixer';
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const cabPaintMat = makeCarPaint(tintOverride ?? 0x0d9488);
  const drumWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.34 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.38 });
  const chassisMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.56,
    metalness: 0.72,
  });
  const headlampMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0xfef08a,
    emissiveIntensity: 0.78,
  });
  const tailLampMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.65,
  });

  // Heavy twin-rail truck chassis
  const frame = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.34, 5.5), chassisMat);
  frame.position.set(0, 0.7, 0);
  bodyGroup.add(frame);

  // Aniconic Cab-Over-Engine cockpit
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.05, 1.82, 1.56), cabPaintMat);
  cab.position.set(0, 1.7, 1.9);
  cab.castShadow = true;
  bodyGroup.add(cab);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.78, 0.12), ctx.glassMat);
  windshield.position.set(0, 2.06, 2.68);
  bodyGroup.add(windshield);

  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.68, 0.9), ctx.glassMat);
  sideWin.position.set(0, 2.06, 1.9);
  bodyGroup.add(sideWin);

  // Sloped Mixing Drum Cradle + Rotating Barrel (`mixerDrum`)
  const cradleFront = new THREE.Mesh(new THREE.BoxGeometry(0.65, 1.0, 0.55), chassisMat);
  cradleFront.position.set(0, 1.25, 0.8);
  bodyGroup.add(cradleFront);
  const cradleRear = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.25, 0.45), chassisMat);
  cradleRear.position.set(0, 1.38, -2.05);
  bodyGroup.add(cradleRear);

  const mixerTiltHolder = new THREE.Group();
  mixerTiltHolder.position.set(0, 1.88, -0.62);
  mixerTiltHolder.rotation.x = -0.22; // tilts upward toward rear chute
  bodyGroup.add(mixerTiltHolder);

  const mixerDrum = new THREE.Group();
  mixerTiltHolder.add(mixerDrum);

  const midBarrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.92, 1.45, 16),
    drumWhiteMat
  );
  midBarrel.rotation.x = Math.PI / 2;
  midBarrel.castShadow = true;
  mixerDrum.add(midBarrel);

  const frontCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.92, 0.95, 16),
    drumWhiteMat
  );
  frontCone.rotation.x = Math.PI / 2;
  frontCone.position.z = 1.2;
  mixerDrum.add(frontCone);

  const rearCone = new THREE.Mesh(
    new THREE.CylinderGeometry(0.92, 0.48, 0.95, 16),
    drumWhiteMat
  );
  rearCone.rotation.x = Math.PI / 2;
  rearCone.position.z = -1.2;
  mixerDrum.add(rearCone);

  // Helical visual stripe rings + fin ribs so drum spin is unmistakably visible!
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 0.9), stripeMat);
    fin.rotation.z = (i * Math.PI) / 2;
    mixerDrum.add(fin);
  }
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.34, 16), stripeMat);
  band.rotation.x = Math.PI / 2;
  mixerDrum.add(band);

  // Rear pouring funnel & extendable chute
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.22, 1.25), chassisMat);
  chute.position.set(0, 1.65, -2.55);
  chute.rotation.x = 0.42;
  bodyGroup.add(chute);

  for (const lx of [-0.76, 0.76]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.1), headlampMat);
    hl.position.set(lx, 1.06, 2.75);
    bodyGroup.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.1), tailLampMat);
    tl.position.set(lx, 0.88, -2.75);
    bodyGroup.add(tl);
  }

  const wheels: THREE.Object3D[] = [];
  for (const wz of [1.92, -0.7, -1.92]) {
    for (const wx of [-1.02, 1.02]) {
      const w = buildDetailedAlloyWheel(0.49, 0.31, ctx.tireMat, ctx.alloyMat, chassisMat);
      w.position.set(wx, 0.49, wz);
      root.add(w);
      wheels.push(w);
    }
  }

  return {
    root,
    bodyGroup,
    wheels,
    headlampMat,
    tailLampMat,
    mixerDrum,
    paintableMats: [cabPaintMat, stripeMat],
  };
}
